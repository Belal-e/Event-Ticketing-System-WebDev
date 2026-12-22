import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import "../shared/global.css";
import "./OrganizerHome.css";
import Navbar from "../shared/Components";

function HeroBanner({ companyName, companyLogo, onOpenCategory, numEvents, numAttendees }) {
  return (
    <section className="hero-card">
      <div className="hero-left">
        <div className="company-badge">
          <img src={companyLogo} alt="Company logo"/>                
        </div>

        <h2>{companyName}</h2>
      </div>

      <div className="hero-right">
        <h1>{numEvents} events</h1>
        <h1>{numAttendees} tickets booked</h1>
        <button className="cat-btn" onClick={() => onOpenCategory("statistics")}>
          <span>Statistics</span>
          <span>📊</span>
        </button>
      </div>
    </section>
  );
}

function CategorySection({ section, onViewAll, onAdd, visibleAdd, onEdit, onDelete, onAnalytics }) {
  // TODO: Hide add button if visibleAdd is false
  return (
    <section className="category-section">
      <div className="section-header">
        <h3>{section.title}</h3>
        <div className="header-line"></div>
          <button className="view-all-btn" onClick={onAdd}>
            Add
          </button>
          <button className="view-all-btn" onClick={onViewAll}>
            View all
          </button>
      </div>

      <div className="featured-card">
                {section.featured.map((event) => (
        <section className="featured-info" key={event.id}>
          <div className="featured-meta">
           <h4>{event.name}</h4>
            <p>{event.date}</p>
            <p>{event.time}</p>
            <p>{event.venue}</p>
          </div>
          <div className="featured-img">
            <button className="view-all-btn" onClick={() => onAnalytics(event.id)}>Analytics</button>
            <button className="view-all-btn" onClick={() => onEdit(event.id)}>Edit</button>
            <button className="view-all-btn" onClick={() => onDelete(event.id)}>Delete</button>
          </div>
        </section>
                ))}
      </div>

      <div className="sub-cards-grid">
        {section.subEvents.map((event) => (
          <div className="sub-card" key={event.id}>
            <img src={event.image} alt={event.name} />
            <div className="sub-card-label">
              <h5>{event.name}</h5>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function OrganizerHome() {
  const navigate = useNavigate();
  const [data, setData] = useState({ sections: [], numEvents: 0, ticketsBooked: 0 });
  const [events, setEvents] = useState([]);

  useEffect(() => {
    const loadDashboard = () => {
      fetch("/api/organizer-homepage", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
        .then((res) => {
          if (res.status === 401 || res.status === 403) {
            navigate("/login");
            return null;
          }
          if (!res.ok) throw new Error("Server error");
          return res.json();
        })
        .then((result) => { if (result) setData(result); })
        .catch((err) => console.error("Failed to fetch organizer events:", err));
    };

    loadDashboard();
    window.addEventListener("focus", loadDashboard);
    return () => window.removeEventListener("focus", loadDashboard);
  }, [navigate]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("/api/attendee-homepage/me", {
      cache: "no-store",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(setUser)
      .catch((err) => console.error("Failed to fetch user:", err));
  }, []);

  // useEffect(() => {
  //           const fetchEvents = async () => {
  //           try {
  //               setLoading(true);
  //               setError("");

  //               const response = await fetch(API_URL);

  //               if (!response.ok) {
  //                   throw new Error("Failed to fetch events.");
  //               }

  //               const data = await response.json();

  //               if (!Array.isArray(data)) {
  //                   throw new Error("Invalid events response.");
  //               }

  //               setEvents(data);
  //           } catch (err) {
  //               console.error("Error fetching events:", err);
  //               setError("Unable to load events. Please try again.");
  //           } finally {
  //               setLoading(false);
  //           }
  //       };

  //       fetchEvents();
  // })

  function handlePastEvents(category) {
    navigate('/events/all?period=past')
  }

  function handleOpenEvents(category) {
    navigate('/events/all?period=future')
  }

  function handleNewEvent() {
    navigate('/events/add')
  }

  function handle_logout(){
    console.log("Not implemented");
    navigate('/login');
  }


  function handleEditEvent(eventId) {
  navigate(`/events/${eventId}/edit`);
  }

  async function handleDeleteEvent(eventId){
    // Ask for confirmation before deleting.
    const confirmed = window.confirm("Are you sure you want to delete this event?");

     if (!confirmed) {
        return;
    }

    try{
      const token = localStorage.getItem('token');

      const response = await fetch(`http://localhost:3000/event/${eventId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const result = await response.json();

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem('token');
            navigate('/login');
            return;
        }

        if (!response.ok) {
            throw new Error(result.error || 'Failed to delete event.');
        }

        alert("Event deleted successfully.");

        // Refresh the dashboard to reflect the deletion.
        window.location.reload();
    } catch(err){
        console.error("Error deleting event:", err);
        alert(err.message);
    }
  }

  const initials =
    `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase();
  const avatarUrl =
    user?.profileImage ||
    `https://placehold.co/60x60/111111/FFFFFF?text=${initials}`;


  const firstEventId =
    data.sections?.find((s) => s.featured?.length > 0)?.featured?.[0]?.id ||
    data.sections?.find((s) => s.subEvents?.length > 0)?.subEvents?.[0]?.id ||
    null;

  function handleOpenAnalytics(eventId) {
    if (eventId) {
      navigate(`/events/${eventId}/analytics`);
    } else if (firstEventId) {
      navigate(`/events/${firstEventId}/analytics`);
    } else {
      navigate("/analytics");
    }
  }

  return (
    <div className="page-wrapper">
      <Navbar
        userAvatar={avatarUrl}
        onOpenEvents={handleOpenEvents}
      />

      <main className="content-container">
        <HeroBanner
          companyName={user?.firstName}
          companyLogo={avatarUrl}
          numEvents={data.numEvents}
          numAttendees={data.ticketsBooked}
          onOpenCategory={() => handleOpenAnalytics()}
        />

       {/* {loading ? (
          <p style={{ textAlign: "center" }}>Loading events...</p>
        ) : ( */}
          {data.sections.map((section) => (
            <CategorySection
              key={section.id}
              section={section}
              onViewAll={section.id === "prevev" ? handlePastEvents : handleOpenEvents}
              onAdd={() => handleNewEvent()}
              visibleAdd={section.id === 'activeev'}
              onEdit={handleEditEvent}
              onDelete={handleDeleteEvent}
              onAnalytics={handleOpenAnalytics}
            />
          ))}
        {/*)}*/}

        <footer className="page-footer">
          <button className="logout-btn" onClick={handle_logout}>Log out</button>
          <button className="logout-btn" onClick={handleNewEvent}>New event</button>
          <button className="logout-btn" onClick={handleOpenEvents}>All active events</button>
          <button className="logout-btn" onClick={handlePastEvents}>All past events</button>
        </footer>
      </main>
    </div>
  );
}