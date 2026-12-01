import AttendeeHome from "./belal-home/AttendeeHome";
import Login from "./khaled-auth/Login";
import Signup from "./khaled-auth/Signup";
import {Routes, Route} from "react-router";



export default function App() {
  return (
      <Routes>
        <Route path = "/" element={<Signup/>}></Route>
        <Route path = "/login" element={<Login/>}></Route>
        <Route path = "/attendee-homepage" element={<AttendeeHome/>}></Route>
      </Routes>
  );
}