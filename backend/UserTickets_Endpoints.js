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
                event_title: Event["title"],
                poster_img: Event["image"],
                category: Event["category"],
                no_seats: booking["quantity"],
                seat_type: booking["SeatCategory"],
                event_status: Event["status"],
                start_time: Event["startTime"],
                date: Event["date"],
                rating: booking["Rating"]
            }
            User_events.push(Event_User)
        }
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
router.put("/:event_title",async (req,res)=>{
    try{
        await Events.updateOne({title: req.params.event_title},{status: req.body["status"]});
        res.send(`${req.params.event_title} changed to ${req.body["status"]}`);
        console.log(`${req.params.event_title} changed to ${req.body["status"]}`);
    }
    catch(exception){
        console.log(exception);
        res.send("Failed to update event");
    }
})

export default router;