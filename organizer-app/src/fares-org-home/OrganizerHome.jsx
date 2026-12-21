import { useNavigate } from "react-router";
import "../shared/global.css";
import "./OrganizerHome.css";

const EVENT_SECTIONS = [
  {
    id: "activeev",
    title: "Active events",
    featured:[

    {
      id: 1,
      name: "Saad El Oud",
      date: "Nov 21",
      time: "8:00 PM",
      venue: "Cairo Jazz Club",
      image: "https://placehold.co/400x220/7B2189/FFFFFF?text=Saad+El+Oud",
    },
          {
        id: 2,
      name: "RB Symphonic",
            date: "Dec 5",
      time: "5:00 PM",
      venue: "Cairo Jazz Club",
      image: "https://placehold.co/400x220/C61B8D/FFFFFF?text=RB+Symphonic",
      },
    ],
    subEvents: []
  },
  {
    id: "prevev",
    title: "Previous events",
    featured:[],
    subEvents: [
      {
        id: 3,
      name: "Al Ahly v. Zamalek FC",
      image: "https://placehold.co/400x220/C61B8D/FFFFFF?text=Ahly+vs+Zamalek",
      },
      {
        id: 4,
        name: "Abu Dhabi GP",
        image: "https://placehold.co/300x160/1A1A1A/FFFFFF?text=Abu+Dhabi+GP",
      },
      {
        id: 5,
        name: "EGY vs ALG",
        image: "https://placehold.co/300x160/7B2189/FFFFFF?text=EGY+vs+ALG",
      },
      {
        id: 6,
        name: "Taha Desouky",
        image: "https://placehold.co/400x220/DE178B/FFFFFF?text=Taha+Desouky",
      },
      {
        id: 7,
        name: "Max Amini",
        image: "https://placehold.co/300x160/89228A/FFFFFF?text=Max+Amini",
      },
      {
        id: 8,
        name: "Ahmed Amin",
        image: "https://placehold.co/300x160/B61C8C/FFFFFF?text=Ahmed+Amin",
      },
    ],
  },
];

export function Navbar({ userAvatar, onOpenEvents }) {
  return (
    <header className="navbar">
      <div className="brand">
        <span className="brand-icon">🎟️</span>
        <h2>Tickety</h2>
      </div>

      <div className="avatar-badge">
        <img src={userAvatar} alt="User Avatar" />
      </div>

      <nav className="nav-pills">
        <button className="nav-btn active">Home</button>
        <button className="nav-btn" onClick={() => onOpenEvents("all")}>
          Events
        </button>
        <button className="nav-btn">Account</button>
        <button className="nav-btn" onClick={() => onOpenEvents("all")}>
          🔍
        </button>
      </nav>
    </header>
  );
}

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
        <h1>{numAttendees} attendees</h1>
        <button className="cat-btn" onClick={() => onOpenCategory("statistics")}>
          <span>Statistics</span>
          <span>📊</span>
        </button>
      </div>
    </section>
  );
}

function CategorySection({ section, onViewAll, onAdd, visibleAdd , onEdit, onDelete}) {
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

  function handleOpenEvents(category) {
    console.log("Navigate to All Events with filter:", category);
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

  return (
    <div className="page-wrapper">
      <Navbar
        userAvatar="https://placehold.co/60x60/111111/FFFFFF?text=LH"
        onOpenEvents={handleOpenEvents}
      />

      <main className="content-container">
        <HeroBanner
          companyName="AERO Entertainment Inc."
          companyLogo="https://placehold.co/128x128/111111/FFFFFF?text=A"
          numEvents="22"
          numAttendees="21229"
          onOpenCategory={handleOpenEvents}
        />

        {EVENT_SECTIONS.map((section) => (
          <CategorySection
            key={section.id}
            section={section}
            onViewAll={() => handleOpenEvents(section.id)}
            onAdd={() => handleNewEvent()}
            visibleAdd={section.id === 'activeev'}
            onEdit={handleEditEvent}
            onDelete={handleDeleteEvent}
          />
        ))}

        <footer className="page-footer">
          <button className="logout-btn" onClick={handle_logout}>Log out</button>
        </footer>
      </main>
    </div>
  );
}