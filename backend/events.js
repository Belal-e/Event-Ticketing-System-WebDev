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

export default router;