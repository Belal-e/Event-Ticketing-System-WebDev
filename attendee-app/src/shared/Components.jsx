import icon from '../../../shared/imgs/Tickety logo.png'
import {useNavigate} from "react-router";


export default function Navbar({ userAvatar, onOpenEvents }) {
  const navigate = useNavigate();
  return (
    <header className="navbar">
      <div className="brand">
        <img src={icon} width={20} height={40}></img>
        <h2>Tickety</h2>
      </div>

      <div className="avatar-badge">
        <img src={userAvatar} alt="User Avatar" />
      </div>

      <nav className="nav-pills">
        <button className="nav-btn active" onClick={()=>navigate("/attendee-homepage")}>Home</button>
        <button className="nav-btn" onClick={() => onOpenEvents("all")}>
          Events
        </button>
        <button className="nav-btn" onClick={
          ()=>{
            navigate("/attendee-homepage/UserTicket")
        }
      
      
      
      }>Tickets</button>
        <button className="nav-btn" onClick={() => onOpenEvents("all")}>
          🔍
        </button>
      </nav>
    </header>
  );
}