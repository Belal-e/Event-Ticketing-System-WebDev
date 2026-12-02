import OrganizerHome from "./fares-org-home/OrganizerHome";
import AddEvent from './khaled-new-event/Addevent'
import EditEvent from "./ziad-edit-event/edit_event";

import {Routes, Route} from "react-router";



export default function App() {
  return (
      <Routes>
        <Route path = "/" element={<OrganizerHome/>}></Route>
        <Route path='/add-event' element={<AddEvent/>}></Route>
        <Route path='/events/:eventId/edit' element={<EditEvent/>}></Route>
      </Routes>
  );
}

