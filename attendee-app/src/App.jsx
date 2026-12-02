import AttendeeHome from "./belal-home/AttendeeHome";
import Login from "./khaled-auth/Login";
import EventDetails from './philo-details/EventDetails'
import Signup from "./khaled-auth/Signup";
import UserTicket from "./omar-tickets/UserTicket";
import {Routes, Route} from "react-router";



export default function App() {
  return (
      <Routes>
        <Route path = "/" element={<Signup/>}></Route>
        <Route path = "/login" element={<Login/>}></Route>
        <Route path = "/attendee-homepage" element={<AttendeeHome/>}></Route>
        <Route path = "/attendee-homepage/UserTicket" element={<UserTicket />}></Route>
        <Route path = "/event-details" element={<EventDetails/>}></Route>
      </Routes>
  );
}

