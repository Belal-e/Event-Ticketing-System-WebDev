import { useLocation, useNavigate } from "react-router";
import icon from "../../../shared/imgs/Tickety logo.png";

export function Navbar({ userAvatar, onOpenEvents }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleEvents = () => {
    if (typeof onOpenEvents === "function") {
      onOpenEvents("all");
    } else {
      navigate("/all-events");
    }
  };

  return (
    <header className="navbar">
      <div className="brand">
        <img src={icon} width={20} height={40} alt="Tickety logo" />
        <h2>Tickety</h2>
      </div>

      {userAvatar && (
        <div className="avatar-badge">
          <img src={userAvatar} alt="User Avatar" />
        </div>
      )}

      <nav className="nav-pills">
        <button
          type="button"
          className={`nav-btn ${pathname === "/attendee-homepage" ? "active" : ""}`}
          onClick={() => navigate("/attendee-homepage")}
        >
          Home
        </button>
        <button
          type="button"
          className={`nav-btn ${pathname === "/all-events" ? "active" : ""}`}
          onClick={handleEvents}
        >
          Events
        </button>
        <button
          type="button"
          className={`nav-btn ${pathname === "/events/add" ? "active" : ""}`}
          onClick={() => navigate("/events/add")}
        >
          Tickets
        </button>
        <button
          type="button"
          className="nav-btn"
          aria-label="Search events"
          onClick={handleEvents}
        >
          🔍
        </button>
      </nav>
    </header>
  );
}

export default Navbar;