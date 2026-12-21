import express from 'express'
import { authenticateToken } from './auth.js'
const router = express.Router();
router.use(express.json());

import { Users, Events, Bookings, Reports } from './Database_Connection.js'; //Reports added (Philo)

//========================================================Api Calls for User_Tickets======================================================================

//Get all tickets user has booked

/*
    Get all tickets user has booked
    Return event: 
                Event Name,
                Event poster Image,
                Event Category, 
                Number of seats booked,
                Seat Category
                Event Date
                Event Start Time
                Event Status (Used to filter upcoming events from previous events)
                Rating (It is not shown if event is upcoming)
*/

// /UserTicket/
router.get("/", authenticateToken, async (req, res) => {
    try {
        const user_id = req.user.sub;
        const bookings = await Bookings.find({ _userid: user_id });

        let User_events = [];
        for (let booking of bookings) {
            const event = await Events.findOne({ _id: booking._eventid });
            if (!event) {
                continue;
            }

            if (Array.isArray(booking.tickets) && booking.tickets.length > 0) {
                for (const ticketType of booking.tickets) {
                    const quantity = Number(ticketType.bookedSeats);

                    if (!Number.isFinite(quantity) || quantity < 1) {
                        continue;
                    }

                    User_events.push({
                        event_id: event._id,
                        event_title: event.title,
                        poster_img: event.image,
                        category: event.category,
                        no_seats: quantity,
                        seat_type: ticketType.name,
                        event_status: event.status,
                        time: event.time,
                        date: event.date,
                        rating: booking.Rating,
                        comment: booking.Comment
                    });
                }
            } else {
                const quantity = Number(booking.quantity);

                if (!Number.isFinite(quantity) || quantity < 1) {
                    continue;
                }

                User_events.push({
                    event_id: event._id,
                    event_title: event.title,
                    poster_img: event.image,
                    category: event.category,
                    no_seats: quantity,
                    seat_type: booking.tickets[0].name,
                    event_status: event.status,
                    time: event.time,
                    date: event.date,
                    rating: booking.Rating,
                    comment: booking.Comment
                });
            }
        }

        console.log(User_events);
        console.log("Got Tickets of user Successfully");
        return res.json(User_events);
    }
    catch (exception) {
        console.log(exception);
        return res.status(500).json({ error: "Failed to get tickets of user" });
    }
})

//Used to update rating of a ticket
// /UserTicket/:event_title
router.put("/:event_title/rate", authenticateToken, async (req, res) => {
    try {
        const Event = await Events.findOne({ title: req.params.event_title });
        console.log(Event);
        await Bookings.updateOne({ _userid: req.user.sub, _eventid: Event["_id"] }, { Rating: req.body["rating"] });
        console.log("Successfully changed rating");
        res.send("Successfully changed rating");
    }
    catch (exception) {
        console.log(exception);
        res.send("Failed to update rating");
    }
})

//Report organizer (Philo)
// POST /UserTicket/report-organizer
router.post("/report-organizer", authenticateToken, async (req, res) => {
    if (!req.user?.role || req.user.role !== "Attendee") {
        return res.status(403).json({ error: "Only attendees can report an organizer." });
    }

    try {
        const eventId = typeof req.body?.eventId === "string" ? req.body.eventId.trim() : "";
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
        const details = typeof req.body?.details === "string" ? req.body.details.trim() : "";

        if (!eventId) {
            return res.status(400).json({ error: "Event ID is required." });
        }
        if (!reason) {
            return res.status(400).json({ error: "Please select or enter a reason for reporting." });
        }

        const event = await Events.findById(eventId).lean();
        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        const booking = await Bookings.findOne({ _userid: req.user.sub, _eventid: event._id }).lean();
        if (!booking) {
            return res.status(403).json({ error: "You can only report organizers of events you booked." });
        }

        const report = new Reports({
            reporterId: req.user.sub,
            reporterRole: "Attendee",
            reportedUserId: event.organizerId || undefined,
            reportedRole: "Organizer",
            eventId: event._id,
            bookingId: booking._id,
            reason,
            details,
            status: "Open"
        });
        await report.save();

        return res.status(201).json({
            report,
            message: "Organizer reported successfully."
        });
    } catch (exception) {
        console.log("Error reporting organizer:", exception);
        return res.status(500).json({ error: "Failed to report organizer." });
    }
});

//post comment to an event
router.post("/:event_title", authenticateToken, async (req, res) => {
    try {
        const UserComment = {
            _userid: req.user.sub,
            Comment: req.body["Comment"]
        }
        const event = await Events.findOne({ title: req.params.event_title })
        //check if user has commented in booking
        const booking = await Bookings.findOne({ _userid: UserComment._userid, _eventid: event._id });
        if (booking.Comment == "") {
            //new comment update booking and insert it in Comments array of event
            await Bookings.updateOne({ _userid: UserComment._userid, _eventid: event._id }, { Comment: UserComment.Comment });
            const All_Comments = event.Comments;
            All_Comments.push(UserComment);
            await Events.updateOne({ title: req.params.event_title }, { Comments: All_Comments });
            console.log("Added comment");
            res.send("Successfully added comment");
        }
        else {
            //User Already Commented update booking and update it in Comments array of event
            await Bookings.updateOne({ _userid: UserComment._userid, _eventid: event._id }, { Comment: UserComment.Comment });
            const All_Comments = event.Comments;
            //if there are duplicate comments we can change any since we don't store comment based on user
            for (const com of All_Comments) {
                if (com._userid == UserComment._userid) {
                    com.Comment = UserComment.Comment;
                    break;
                }
            }
            await Events.updateOne({ title: req.params.event_title }, { Comments: All_Comments });
            console.log("updated comment");
            res.send("Successfully updated comment");
        }
    }
    catch (exception) {
        console.log(exception);
        res.send("Failed to update comment");
    }
})

export default router;