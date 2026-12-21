import AllEventsOrg from "./fares-org-home/AllEventsOrg";
import OrganizerHome from "./fares-org-home/OrganizerHome";
import Signup from "./khaled-auth/Signup";
import Login from "./khaled-auth/Login";
import AddEvent from './khaled-new-event/Addevent'
import EditEvent from "./ziad-edit-event/edit_event";
import OrganizerAnalytics from "./philo-analytics/OrganizerAnalytics";

import {Routes, Route, Navigate} from "react-router";

function SignedInRoute({ children }) { //Validate if user is Organizer before allowing them to move to restricted pages
  const token = localStorage.getItem("token");

  if (!token) {
      return <Navigate to="/login"/>;
  }
  return children;
}

export default function App() {
  return (
      <Routes>
        <Route path='/' element={<Signup/>}/>
        <Route path='/login' element={<Login/>}/>
        <Route path='/home' 
        element={
          //<SignedInRoute>
            <OrganizerHome/>
          //</SignedInRoute>
        }/>
        <Route path='/events/all'
        element={
          //<SignedInRoute>
            <AllEventsOrg/>
          //</SignedInRoute>
        }/>
        <Route path='/events/add'
        element={
          //<SignedInRoute>
            <AddEvent/>
          //</SignedInRoute>
        }/>
        <Route path='/events/:eventId/edit' element={
          //<SignedInRoute>
            <EditEvent/>
          //</SignedInRoute>
        }/>
        <Route path='/analytics' element={
          //<SignedInRoute>
            <OrganizerAnalytics/>
          //</SignedInRoute>
        }/>
        <Route path='/events/:eventId/analytics' element={
          //<SignedInRoute>
            <OrganizerAnalytics/>
          //</SignedInRoute>
        }/>
      </Routes>
  );
}

