import express, { json } from 'express'
const router = express.Router();
router.use(express.json());

import { Users, Events, Bookings } from './Database_Connection.js';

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

// /UserTicket/:id
router.get("/:id", async (req, res) => {
    try {
        const user_id = req.params.id;

        const User = await Users.find({ _id: user_id });
        const bookings = await Bookings.find({ _userid: user_id });
        let User_events = [];
        for (let booking of bookings) {
            const Event = await Events.findOne({ _id: booking["_eventid"] }); //get event
            const Event_User = {
                event_id: Event["_id"],
                event_title: Event["title"],
                poster_img: Event["image"],
                category: Event["category"],
                no_seats: booking["quantity"],
                seat_type: booking["SeatCategory"],
                event_status: Event["status"],
                start_time: Event["startTime"],
                date: Event["date"],
                rating: booking["Rating"],
                comment: booking["Comment"]
            }
            User_events.push(Event_User)
        }
        console.log(User_events);
        console.log("Got Tickets of user Successfully");
        res.send(JSON.stringify(User_events));
    }
    catch (exception) {
        console.log(exception);
        res.send("Failed to get tickets of user")
    }
})

//Used to update rating of a ticket
// /UserTicket/:id/:event_title
router.put("/:id/:event_title", async (req, res) => {

    try {
        const Event = await Events.findOne({ title: req.params.event_title });
        console.log(Event);
        await Bookings.updateOne({ _userid: req.params.id, _eventid: Event["_id"] }, { Rating: req.body["rating"] });
        console.log("Successfully changed rating");
        res.send("Successfully changed rating");
    }
    catch (exception) {
        console.log(exception);
        res.send("Failed to update rating");
    }
})

//Used to update upcoming tickets to finished
// /UserTicket/:event_title
router.put("/:event_title", async (req, res) => {
    try {
        await Events.updateOne({ title: req.params.event_title }, { status: req.body["status"] });
        res.send(`${req.params.event_title} changed to ${req.body["status"]}`);
        console.log(`${req.params.event_title} changed to ${req.body["status"]}`);
    }
    catch (exception) {
        console.log(exception);
        res.send("Failed to update event");
    }
})

//post comment to an event
router.post("/:event_title", async (req, res) => {
    try {
        const UserComment = {
            Userid: req.body["userid"],
            Comment: req.body["Comment"]
        }
        const event = await Events.findOne({ title: req.params.event_title })
        //check if user has commented in booking
        const booking = await Bookings.findOne({ _userid: UserComment.Userid, _eventid: event._id });
        if (booking.Comment == "") {
            //new comment update booking and insert it in Comments array of event
            await Bookings.updateOne({ _userid: UserComment.Userid, _eventid: event._id }, { Comment: UserComment.Comment });
            const All_Comments = event.Comments;
            All_Comments.push(UserComment);
            await Events.updateOne({ title: req.params.event_title }, { Comments: All_Comments });
            console.log("Added comment");
            res.send("Successfully added comment");
        }
        else {
            //User Already Commented update booking and update it in Comments array of event
            await Bookings.updateOne({ _userid: UserComment.Userid, _eventid: event._id }, { Comment: UserComment.Comment });
            const All_Comments = event.Comments;
            //if there are duplicate comments we can change any since we don't store comment based on user
            for (const com of All_Comments) {
                if (com.Userid == UserComment.Userid) {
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