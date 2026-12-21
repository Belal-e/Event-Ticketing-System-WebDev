import express from 'express';
import { Events } from './Database_Connection.js';
import { authenticateToken } from './auth.js';
const router = express.Router();
router.use(express.json());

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