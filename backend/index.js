import express from 'express'
import cors from 'cors'
import UserTicket_Router from './UserTickets_Endpoints.js';
import AttendeeHome_Router from './attendeehome_Endpoints.js';
import AuthRouter from './auth.js';
import EventRouter from './events.js';
import {Database_Connect} from './Database_Connection.js';
const app = express();
app.use(express.json());
app.use(cors());
app.use('/UserTicket',UserTicket_Router); //router for UserTickets
app.use('/auth',AuthRouter);
app.use('/event',EventRouter);
app.use('/attendee-homepage', AttendeeHome_Router)

app.listen(3000, () => {
    console.log("Server listening on http://localhost:3000");
    Database_Connect();
});