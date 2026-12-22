import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.resolve(__dirname, ".env")
});

import express from 'express'
import cors from 'cors'
import UserTicket_Router from './UserTickets_Endpoints.js';
import AttendeeHome_Router from './attendeehome_Endpoints.js';
import AuthRouter from './auth.js';
import EventRouter from './events.js';
import {Database_Connect} from './Database_Connection.js';
import EventDetailsRouter from './EventDetails_Endpoints.js'; //Philo
import { organizerAnalyticsEventRouter, organizerAnalyticsBookingRouter } from './OrganizerAnalytics_Endpoints.js'; //Philo
import OrganizerHome_Router from './organizerhome_Endpoints.js';
const app = express();
app.use(express.json({ limit: '15mb' }));
app.use(cors());
app.use('/UserTicket',UserTicket_Router); //router for UserTickets
app.use('/auth',AuthRouter);
app.use('/event', organizerAnalyticsEventRouter); //router for OrganizerAnalytics (Philo)
app.use('/event', EventDetailsRouter); //router for EventDetails (Philo)
app.use('/event',EventRouter);
app.use('/bookings', organizerAnalyticsBookingRouter); //router for booking check-in (Philo)
app.use('/attendee-homepage', AttendeeHome_Router)
app.use('/organizer-homepage', OrganizerHome_Router);


app.use('/organizer-homepage', OrganizerHome_Router);

app.listen(3000, () => {
    console.log("Server listening on http://localhost:3000");
    Database_Connect();
});