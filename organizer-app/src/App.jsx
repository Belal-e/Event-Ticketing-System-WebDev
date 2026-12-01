import OrganizerHome from "./fares-org-home/OrganizerHome";
import {Routes, Route} from "react-router";



export default function App() {
  return (
      <Routes>
        <Route path = "/" element={<OrganizerHome/>}></Route>
      </Routes>
  );
}