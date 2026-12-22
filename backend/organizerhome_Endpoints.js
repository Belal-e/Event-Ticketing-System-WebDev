import express from "express";
import { Events, Bookings } from "./Database_Connection.js";
import { authenticateToken } from "./auth.js";

const router = express.Router();

// GET /organizer-homepage
router.get("/", authenticateToken, async (req, res) => {
    if (req.user.role !== "Organizer") {
        return res.status(403).json({ error: "Organizer access required." });
    }
    try {
        const events = await Events.find({ organizerId: req.user.sub })
            .sort({ date: 1 })
            .lean();

        const now = new Date();
        const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
            .map((n) => String(n).padStart(2, "0"))
            .join("-");
        const isPast = (e) => e.status === "Finished" || e.date < today;

        const mapEvent = (e) => ({
            id: e._id,
            name: e.title,
            date: e.date || "TBA",
            time: e.time || "TBA",
            venue: e.location?.venue || "TBA",
            image: e.image,
        });

        // Count booked tickets from both Events.tickets[].bookedSeats and Bookings collection
        const eventIds = events.map((e) => e._id);
        const bookings = eventIds.length > 0
            ? await Bookings.find({ _eventid: { $in: eventIds } })
                .select("_eventid quantity tickets")
                .lean()
            : [];

        const bookingCountByEvent = {};
        for (const b of bookings) {
            const key = String(b._eventid);
            const qty =
                Array.isArray(b.tickets) && b.tickets.length > 0
                    ? b.tickets.reduce((s, t) => s + (Number(t.bookedSeats) || 0), 0)
                    : Number(b.quantity) || 0;
            bookingCountByEvent[key] = (bookingCountByEvent[key] || 0) + qty;
        }

        const ticketsBooked = events.reduce((sum, e) => {
            const seatCount = (e.tickets || []).reduce(
                (s, t) => s + (Number(t.bookedSeats) || 0),
                0
            );
            const bookingCount = bookingCountByEvent[String(e._id)] || 0;
            return sum + Math.max(seatCount, bookingCount);
        }, 0);

        res.json({
            numEvents: events.length,
            ticketsBooked,
            sections: [
                { id: "activeev", title: "Active events",
                  featured: events.filter((e) => !isPast(e)).map(mapEvent), subEvents: [] },
                { id: "prevev", title: "Previous events",
                  featured: [], subEvents: events.filter(isPast).reverse().map(mapEvent) },
            ],
        });
    } catch (err) {
        console.error("Organizer home route error:", err);
        res.status(500).json({ error: "Failed to load events" });
    }
});

export default router;