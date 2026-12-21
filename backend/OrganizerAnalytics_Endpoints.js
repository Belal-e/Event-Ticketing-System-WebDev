import express from 'express';
import mongoose from 'mongoose';
import { Events, Bookings, Users } from './Database_Connection.js';
import { authenticateToken } from './auth.js';

export const organizerAnalyticsEventRouter = express.Router();
export const organizerAnalyticsBookingRouter = express.Router();

organizerAnalyticsEventRouter.use(express.json());
organizerAnalyticsBookingRouter.use(express.json());

//========================================================Api Calls for OrganizerAnalytics======================================================================

const VALID_CHECKIN_STATUSES = ["Checked In", "Not Checked In", "No-Show"];

function isValidObjectId(id) {
    return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

//Get event analytics and bookings
// /event/:eventId/analytics
organizerAnalyticsEventRouter.get('/:eventId/analytics', authenticateToken, async (req, res) => {
    if (!req.user?.role || req.user.role !== "Organizer") {
        return res.status(403).json({ error: "Organizer access required." });
    }

    try {
        const { eventId } = req.params;
        if (!isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const event = await Events.findById(eventId).lean();
        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        if (event.organizerId && String(event.organizerId) !== String(req.user.sub)) {
            return res.status(403).json({ error: "You do not have access to this event's analytics." });
        }

        const [organizerUser, bookings] = await Promise.all([
            Users.findById(req.user.sub)
                .select("firstName lastName role profileImage")
                .lean(),
            Bookings.find({ _eventid: event._id })
                .populate("_userid", "firstName lastName email phone")
                .sort({ bookingDate: -1 })
                .lean()
        ]);

        const totalRegistered = bookings.length;
        const checkedInCount = bookings.filter((b) => b.checkInStatus === "Checked In").length;
        const noShowCount = bookings.filter((b) => b.checkInStatus === "No-Show").length;
        const pendingCheckIn = Math.max(0, totalRegistered - checkedInCount);
        const totalRevenue = bookings.reduce((sum, b) => sum + (Number(b.totalPrice) || 0), 0);
        const checkedInPercent = totalRegistered > 0
            ? Number(((checkedInCount / totalRegistered) * 100).toFixed(1))
            : 0;

        const organizer = organizerUser
            ? {
                name: [organizerUser.firstName, organizerUser.lastName].filter(Boolean).join(" ").trim() || "Organizer",
                role: organizerUser.role || "Organizer",
                avatar: organizerUser.profileImage || ""
            }
            : null;

        return res.status(200).json({
            event,
            organizer,
            bookings,
            summary: {
                totalRegistered,
                checkedInCount,
                pendingCheckIn,
                noShowCount,
                totalRevenue,
                checkedInPercent
            }
        });
    } catch (error) {
        console.error("Error loading event analytics:", error);
        return res.status(500).json({ error: "Failed to load event analytics." });
    }
});

//Get all bookings for an event
// /event/:eventId/bookings
organizerAnalyticsEventRouter.get('/:eventId/bookings', authenticateToken, async (req, res) => {
    if (!req.user?.role || req.user.role !== "Organizer") {
        return res.status(403).json({ error: "Organizer access required." });
    }

    try {
        const { eventId } = req.params;
        if (!isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const event = await Events.findById(eventId).lean();
        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        if (event.organizerId && String(event.organizerId) !== String(req.user.sub)) {
            return res.status(403).json({ error: "You do not have access to this event's bookings." });
        }

        const bookings = await Bookings.find({ _eventid: event._id })
            .populate("_userid", "firstName lastName email phone")
            .sort({ bookingDate: -1 })
            .lean();

        return res.status(200).json({ bookings });
    } catch (error) {
        console.error("Error loading event bookings:", error);
        return res.status(500).json({ error: "Failed to load event bookings." });
    }
});

//Update attendee check-in status
// /bookings/:bookingId/checkin
organizerAnalyticsBookingRouter.patch('/:bookingId/checkin', authenticateToken, async (req, res) => {
    if (!req.user?.role || req.user.role !== "Organizer") {
        return res.status(403).json({ error: "Organizer access required." });
    }

    try {
        const { bookingId } = req.params;
        if (!isValidObjectId(bookingId)) {
            return res.status(400).json({ error: "Invalid booking ID." });
        }

        const nextStatus = typeof req.body?.status === "string"
            ? req.body.status.trim()
            : "";
        if (!VALID_CHECKIN_STATUSES.includes(nextStatus)) {
            return res.status(400).json({
                error: "Status must be 'Checked In', 'Not Checked In', or 'No-Show'."
            });
        }

        const booking = await Bookings.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ error: "Booking not found." });
        }

        const event = await Events.findById(booking._eventid).lean();
        if (!event) {
            return res.status(404).json({ error: "Associated event not found." });
        }

        if (event.organizerId && String(event.organizerId) !== String(req.user.sub)) {
            return res.status(403).json({ error: "You do not have permission to update this booking." });
        }

        booking.checkInStatus = nextStatus;
        booking.checkInTime = nextStatus === "Checked In"
            ? String(req.body?.checkInTime || new Date().toISOString())
            : "";

        await booking.save();

        return res.status(200).json({ booking });
    } catch (error) {
        console.error("Error updating check-in status:", error);
        return res.status(500).json({ error: "Failed to update check-in status." });
    }
});
