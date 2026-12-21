import express from 'express';
import { Events } from './Database_Connection.js';
import { authenticateToken } from './auth.js';
const router = express.Router();
router.use(express.json());

const summaryCache = new Map();

function getCommentText(comment) {
    if (typeof comment === "string") return comment.trim();
    if (comment && typeof comment === "object") {
        return String(comment.Comment || comment.comment || comment.text || "").trim();
    }
    return "";
}

function isValidDate(date) {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);

    return parsed.getFullYear() === year &&
        parsed.getMonth() === month - 1 &&
        parsed.getDate() === day;
}

function isValidTime(time) {
    return typeof time === "string" &&
        /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
}

function normalizeEventId(rawId) {
    return decodeURIComponent(String(rawId || "")).replace(/^:/, "");
}

router.get('/:eventId/summary', async (req, res) => {
    try {
        const eventId = normalizeEventId(req.params.eventId);
        const event = await Events.findById(eventId).select("title Comments").lean();
        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        const comments = (event.Comments || [])
            .map(getCommentText)
            .filter(Boolean)
            .slice(0, 100);

        if (comments.length === 0) {
            return res.status(200).json({
                eventId: String(event._id),
                commentCount: 0,
                summary: "There are no comments yet.",
                generatedBy: "none"
            });
        }

        const cacheKey = `${String(event._id)}:${JSON.stringify(comments)}`;
        const cached = summaryCache.get(cacheKey);
        if (cached) {
            return res.status(200).json(cached);
        }

        const apiKey = process.env.AI_API_KEY;
        if (!apiKey) {
            return res.status(503).json({
                error: "AI summary is not configured.",
                commentCount: comments.length
            });
        }

        const apiUrl = process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions";
        const model = process.env.AI_MODEL || "gpt-4o-mini";
        const prompt = [
            `Summarize attendee comments for the event "${event.title || "Untitled Event"}".`,
            "Use 2-4 concise bullet points.",
            "Mention recurring themes and sentiment. Do not invent facts.",
            "Comments:",
            ...comments.map((comment, index) => `${index + 1}. ${comment}`)
        ].join("\n");

        const timeout = AbortSignal.timeout(30000);
        const aiResponse = await fetch(apiUrl, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model,
                temperature: 0.2,
                messages: [
                    { role: "system", content: "You summarize event feedback accurately and neutrally." },
                    { role: "user", content: prompt }
                ]
            }),
            signal: timeout
        });

        if (!aiResponse.ok) {
            const providerError = await aiResponse.text();
            console.error("AI summary provider failed:", providerError);
            return res.status(502).json({ error: "The AI summary provider could not complete the request." });
        }

        const aiData = await aiResponse.json();
        const summary = aiData?.choices?.[0]?.message?.content?.trim();
        if (!summary) {
            return res.status(502).json({ error: "The AI summary provider returned no summary." });
        }

        const payload = {
            eventId: String(event._id),
            commentCount: comments.length,
            summary,
            generatedBy: "ai"
        };
        summaryCache.set(cacheKey, payload);
        return res.status(200).json(payload);
    } catch (err) {
        if (err?.name === "CastError") {
            return res.status(400).json({ error: "Invalid event ID." });
        }
        if (err?.name === "TimeoutError" || err?.name === "AbortError") {
            return res.status(504).json({ error: "The AI summary request timed out." });
        }
        console.error("Failed to summarize event comments:", err);
        return res.status(500).json({ error: "Failed to generate comment summary." });
    }
});

router.get('/:eventId', async (req, res) => {
    try {
        const eventId = normalizeEventId(req.params.eventId);
        if (!eventId || !/^[a-f\d]{24}$/i.test(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const event = await Events.findById(eventId).lean();
        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        return res.status(200).json({ event });
    } catch (err) {
        console.error("Failed to get event:", err);
        return res.status(500).json({ error: "Failed to get event." });
    }
});

router.post('/', authenticateToken, async (req, res) => {
    if (!req.user.role || req.user.role !== "Organizer") {
        return res.sendStatus(401);
    }
    try {
            if (!req.body ||
                !Object.hasOwn(req.body, "title") ||
                !Object.hasOwn(req.body, "category") ||
                !Object.hasOwn(req.body, "description") ||
                !Object.hasOwn(req.body, "date") ||
                !Object.hasOwn(req.body, "time") ||
                !Object.hasOwn(req.body, "location") ||
                !Object.hasOwn(req.body, "tickets") ||
                !Object.hasOwn(req.body, "image")
            ) {
                return res.status(400).json("Request body missing data.");
            }

            if (typeof req.body.title !== "string" ||
                typeof req.body.description !== "string" ||
                typeof req.body.category !== "string"
            ) {
                return res.status(400).json({ error: "Invalid event text fields." });
            }

            const trimmed_title = req.body.title.trim()
            const trimmed_description = req.body.description.trim()

            if (!trimmed_title || !trimmed_description){
                return res.status(400).json({ error: "Title and Description cannot be empty." });
            }

            if (!isValidDate(req.body.date)) {
                return res.status(400).json({ error: "Date must be a valid date in YYYY-MM-DD format." });
            }

            if (!isValidTime(req.body.time)) {
                return res.status(400).json({ error: "Time must be a valid 24-hour time in HH:mm format." });
            }

            const [year, month, day] = req.body.date.split("-").map(Number);
            const [hour, minute] = req.body.time.split(":").map(Number);
            const eventDateTime = new Date(year, month - 1, day, hour, minute);

            if (eventDateTime.getTime() < Date.now()) {
                return res.status(400).json({ error: "Event date and time cannot be in the past." });
            }

            if (!Array.isArray(req.body.tickets)) {
                return res.status(400).json({ error: "Tickets must be provided as a list." });
            }

            const tickets = req.body.tickets.map((ticket) => ({
                name: typeof ticket.name === "string" ? ticket.name.trim() : "",
                price: Number(ticket.price),
                totalSeats: Number(ticket.totalSeats),
                availableSeats: Number(ticket.totalSeats),
                bookedSeats: 0,
            }));

            if (!tickets.length) {
                return res.status(400).json({ error: "Add at least one ticket type." });
            }

            if (tickets.some(ticket => !ticket.name)) {
                return res.status(400).json({ error: "Every ticket type needs a name." });
            }

            if (tickets.some(ticket => !Number.isFinite(ticket.price) || ticket.price < 0)) {
                return res.status(400).json({ error: "Ticket prices must be zero or greater." });
            }

            if (tickets.some(ticket => !Number.isInteger(ticket.totalSeats) || ticket.totalSeats < 1)) {
                return res.status(400).json({ error: "Ticket quantities must be positive whole numbers." });
            }

            const today = new Date();

            const event = new Events({
                "title": trimmed_title,
                "category": req.body['category'],
                "description": trimmed_description,
                "date": req.body['date'],
                "time": req.body['time'],
                "location": req.body['location'],
                "image": req.body['image'] ?? "",
                "tickets": tickets,
                "organizerId": req.user.sub,
                "status": "Upcoming",
            })
            await event.save();
    
            console.log(`Adding event: ${JSON.stringify(event)}`)
            return res.sendStatus(201);
        }
        catch (err) {
            return res.status(500).json({ err : 'Event Creation failed.' });
        }
});


// Get All Events
router.get('/', async (req, res) => {
    try {
        const events = await Events.find().sort({ date: 1 });
        res.status(200).json(events);
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to fetch events." });
    }
});


// Getting One Event
router.get('/:id', async (req, res) => {
    try{

        // Search for the event using the ID received in the URL.
        const event = await Event.findById(req.params.id);

        // Return 404 if the event does not exist.
        if (!event){
            return res.status(404).json({
                error: "Event not found."
            });
        }

        // Return the event information.
        return res.status(200).json(event);
    } catch (err){
        // Handle invalid IDs or database errors.
        return res.status(500).json({
            error: "Failed to fetch event."
        });
    }
});


// Updating an Event (Organizer only)
router.put('/:id', authenticateToken, async (req, res) => {
    // Check that the logged-in user is an organizer
    if (req.user.role !== "Organizer") {
        return res.sendStatus(403);    
    }

    try{
        // Find the event using its ID and verify that it belongs to the currently logged-in organizer.
        const event = await Events.findOne({
            _id: req.params.id,
            organizerId: req.user.sub
        });

        // Return 404 if the event does not exist or does not belong to this organizer.
        if (!event) {
            return res.status(404).json({error: "Event not found."});
        }


        // Extract the updated information sent from the frontend.
        const {title, description, category, date, time, location, tickets, image} = req.body;

        // Validate the required event information.
        if (
            !title?.trim() ||
            !description?.trim() ||
            !category ||
            !isValidDate(date) ||
            !isValidTime(time) ||
            !location?.venue?.trim() ||
            !location?.address?.trim() ||
            !location?.city?.trim() ||
            !Array.isArray(tickets) ||
            tickets.length === 0
        ) {
            return res.status(400).json({
                error: "Invalid event information."
            });
        }

        // Store the updated ticket types.
        const updatedTickets = [];

        for (const ticket of tickets) {

            // Read and clean the ticket information.
            const name = ticket.name?.trim();
            const price = Number(ticket.price);
            const totalSeats = Number(ticket.totalSeats);

            // Check that the ticket information is valid.
            if (
                !name ||
                !Number.isFinite(price) ||
                price < 0 ||
                !Number.isInteger(totalSeats) ||
                totalSeats <= 0
            ) {
                return res.status(400).json({
                    error: "Invalid ticket information."
                });
            }

            // Find the existing ticket type.
            // First try its ID, then fall back to its name.
            const oldTicket =
                event.tickets.id(ticket._id) ||
                event.tickets.find(t => t.name === name);

            // Preserve the number of seats already booked.
            // New ticket types start with zero booked seats.
            const bookedSeats = oldTicket
                ? oldTicket.bookedSeats
                : 0;

            // Do not allow the organizer to reduce total capacity
            // below the number of seats already booked.
            if (totalSeats < bookedSeats) {
                return res.status(400).json({
                    error: `Total seats cannot be less than ${bookedSeats} already booked seats.`
                });
            }

            // Add the updated ticket while preserving its booked seats.
            updatedTickets.push({
                ...(oldTicket ? { _id: oldTicket._id } : {}),
                name,
                price,
                totalSeats,
                bookedSeats,

                // Available seats = total seats - booked seats.
                availableSeats: totalSeats - bookedSeats
            });
        }

        // Update the event's basic information.
        event.title = title.trim();
        event.description = description.trim();
        event.category = category;
        event.date = date;
        event.time = time;
        event.location = location;

        // Replace the old ticket list with the updated ticket list.
        event.tickets = updatedTickets;

        // Update the image only if a new image was provided. Otherwise, keep the existing image.
        if (image !== undefined && image !== "") {
            event.image = image;
        }

        // Save the updated event in MongoDB.
        await event.save();

        // Return the updated event to the frontend.
        return res.status(200).json({message: "Event updated successfully.", event});
        
    } catch (err){
        // Print the error in the backend terminal for debugging.
        console.log(err);

        // Return an error response to the frontend.
        return res.status(500).json({error: "Event update failed."});
    }
});


// Deleting an event. (Organizer only)
router.delete('/:id', authenticateToken, async (req, res) => {
    // Check that the logged-in user is an organizer.
    if (req.user.role !== "Organizer") {
        return res.sendStatus(403);
    }

    try {
        // Find the event using its ID and organizer ID.
        const event = await Events.findOne({
            _id: req.params.id,
            organizerId: req.user.sub
        });

        // Check if the event exists and belongs to this organizer.
        if (!event) {
            return res.status(404).json({error: "Event not found."});
        }

        // Delete only the event from the Events collection.
        await Events.findByIdAndDelete(event._id);

        // Send a success response.
        return res.status(200).json({message: "Event deleted successfully."});
    } catch (err){
        // Display the error in the backend terminal.
        console.log(err);

        // Send an error response.
        return res.status(500).json({error: "Event deletion failed."});
    }
});
export default router;