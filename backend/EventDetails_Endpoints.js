import express from 'express';
import mongoose from 'mongoose';
import crypto from 'crypto';
import { Events, Bookings } from './Database_Connection.js';
import { authenticateToken } from './auth.js';

const router = express.Router();
router.use(express.json());

//========================================================Api Calls for EventDetails======================================================================

function isValidObjectId(id) {
    return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

function generateTicketCode() {
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `TKT-${suffix}`;
}

//Get event details by id
// /event/:eventId
router.get('/:eventId', async (req, res) => {
    try {
        const { eventId } = req.params;
        if (!isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const event = await Events.findById(eventId)
            .populate("Comments._userid", "firstName lastName")
            .lean();

        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        return res.status(200).json({ event });
    } catch (error) {
        console.error("Error fetching event details:", error);
        return res.status(500).json({ error: "Failed to load event details." });
    }
});

//Book tickets for an event
// /event/:eventId/book
router.post('/:eventId/book', authenticateToken, async (req, res) => {
    if (!req.user?.role || req.user.role !== "Attendee") {
        return res.status(403).json({ error: "Only attendees can book tickets." });
    }

    try {
        const { eventId } = req.params;
        if (!isValidObjectId(eventId)) {
            return res.status(400).json({ error: "Invalid event ID." });
        }

        const ticketTypeName = typeof req.body?.ticketTypeName === "string"
            ? req.body.ticketTypeName.trim()
            : "";
        const quantity = Number(req.body?.quantity);

        if (!ticketTypeName) {
            return res.status(400).json({ error: "Ticket type name is required." });
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({ error: "Quantity must be a positive whole number." });
        }

        const existingEvent = await Events.findById(eventId).lean();
        if (!existingEvent) {
            return res.status(404).json({ error: "Event not found." });
        }

        if (existingEvent.status === "Finished") {
            return res.status(400).json({ error: "This event has already finished." });
        }

        const matchingTier = (existingEvent.tickets || []).find(
            (t) => t.name === ticketTypeName
        );
        if (!matchingTier) {
            return res.status(404).json({ error: "Ticket type not found for this event." });
        }

        //reserve seats safely so we don't oversell
        const updatedEvent = await Events.findOneAndUpdate(
            {
                _id: eventId,
                tickets: {
                    $elemMatch: {
                        name: ticketTypeName,
                        availableSeats: { $gte: quantity }
                    }
                }
            },
            {
                $inc: {
                    "tickets.$.availableSeats": -quantity,
                    "tickets.$.bookedSeats": quantity
                }
            },
            { returnDocument: 'after' }
        ).lean();

        if (!updatedEvent) {
            return res.status(409).json({ error: "Not enough tickets available for this type." });
        }

        const unitPrice = Number(matchingTier.price) || 0;
        const totalPrice = unitPrice * quantity;
        const ticketCode = generateTicketCode();

        const booking = new Bookings({
            _userid: req.user.sub,
            _eventid: updatedEvent._id,
            quantity,
            totalPrice,
            bookingDate: new Date(),
            status: "Confirmed",
            paymentStatus: "Paid",
            ticketCode,
            tickets: [
                {
                    name: ticketTypeName,
                    price: unitPrice,
                    bookedSeats: quantity
                }
            ],
            checkInStatus: "Not Checked In",
            checkInTime: ""
        });

        await booking.save();

        return res.status(201).json({
            booking,
            event: updatedEvent
        });
    } catch (error) {
        console.error("Error booking tickets:", error);
        return res.status(500).json({ error: "Failed to complete booking." });
    }
});

export default router;
