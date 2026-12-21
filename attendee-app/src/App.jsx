import AttendeeHome from "./belal-home/AttendeeHome";
import Login from "./khaled-auth/Login";
import EventDetails from './philo-details/EventDetails'
import Signup from "./khaled-auth/Signup";
import UserTicket from "./omar-tickets/UserTicket";
import AllEvents from "./ziad-all-events/all_events";
import {Routes, Route, Navigate } from "react-router";

function SignedInRoute({ children }) { //Validate if user is signed in before allowing them to move to restricted pages
  const token = localStorage.getItem("token");

  if (!token) {
      return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  return (
      <Routes>
              <Route path="/all-events" element={<AllEvents/>}/>
              <Route path='/' element={<Signup/>}/>
              <Route path='/login' element={<Login/>}/>
              <Route path='/attendee-homepage' 
              element={
                //<SignedInRoute>
                  <AttendeeHome/>
                //</SignedInRoute>
              }/>
              <Route path='/events/add'
              element={
                //<SignedInRoute>
                  <UserTicket/>
                //</SignedInRoute>
              }/>
              <Route path='/attendee-homepage/UserTicket'
              element={
                //<SignedInRoute>
                  <UserTicket/>
                //</SignedInRoute>
              }/>
              <Route path='/events/:eventId' element={
                //<SignedInRoute>
                  <EventDetails/>
                //</SignedInRoute>
              }/>
              <Route path='/events/:eventId/edit' element={
                //<SignedInRoute>
                  <EventDetails/>
                //</SignedInRoute>
              }/>
            </Routes>
  );
}

