import { useNavigate } from "react-router";
import "../shared/global.css";
import "./AttendeeHome.css";

const EVENT_SECTIONS = [
  {
    id: "concerts",
    title: "Top Concerts",
    featured: {
      name: "Saad El Oud",
      date: "Nov 21",
      time: "8:00 PM",
      venue: "Cairo Jazz Club",
      image: "/events/saadeloud.png",
    },
    subEvents: [
      {
        id: 1,
        name: "RB Symphonic",
        image: "/events/rbtul8te.png",
      },
      {
        id: 2,
        name: "Saint Levant",
        image: "/events/stlevant.jpg",
      },
    ],
  },
  {
    id: "sports",
    title: "Top Sports",
    featured: {
      name: "Al Ahly v. Zamalek FC",
      date: "Nov 30",
      time: "9:00 PM",
      venue: "Cairo Intl. Stadium",
      image: "/events/ahlyzamalekimages.jpg",
    },
    subEvents: [
      {
        id: 3,
        name: "Abu Dhabi GP",
        image: "/events/f1.png",
      },
      {
        id: 4,
        name: "EGY vs ALG",
        image: "/events/egpalg.png",
      },
    ],
  },
  {
    id: "standup",
    title: "Top Stand-up",
    featured: {
      name: "Taha Desouky",
      date: "Dec 05",
      time: "8:00 PM",
      venue: "Movenpick Theatre",
      image: "/events/azefm.png",
    },
    subEvents: [
      {
        id: 5,
        name: "Max Amini",
        image: "/events/bm.png",
      },
      {
        id: 6,
        name: "Ahmed Amin",
        image: "/events/aam.png",
      },
    ],
  },
];

function Navbar({ userAvatar, onOpenEvents }) {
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
        <button className="nav-btn">Tickets</button>
        <button className="nav-btn" onClick={() => onOpenEvents("all")}>
          🔍
        </button>
      </nav>
    </header>
  );
}

function HeroBanner({ userName, onOpenCategory }) {
  return (
    <section className="hero-card">
      <div className="hero-left">
        <span className="greeting-pill">Hi {userName}</span>
        <h1>Where will your next memory be?</h1>
      </div>

      <div className="hero-right">
        <button className="cat-btn" onClick={() => onOpenCategory("concerts")}>
          <span>Search Concerts</span>
          <span>🎤</span>
        </button>

        <button className="cat-btn" onClick={() => onOpenCategory("sports")}>
          <span>Search Sports</span>
          <span>⚽</span>
        </button>

        <button className="cat-btn" onClick={() => onOpenCategory("standup")}>
          <span>Search Stand-up</span>
          <span>🎙️</span>
        </button>
      </div>
    </section>
  );
}

function CategorySection({ section, onViewAll }) {
  return (
    <section className="category-section">
      <div className="section-header">
        <h3>{section.title}</h3>
        <div className="header-line"></div>
        <button className="view-all-btn" onClick={onViewAll}>
          View all
        </button>
      </div>

      <div className="featured-card">
        <div className="featured-info">
          <h4>{section.featured.name}</h4>
          <div className="featured-meta">
            <p>{section.featured.date}</p>
            <p>{section.featured.time}</p>
            <p>{section.featured.venue}</p>
          </div>
        </div>
        <div className="featured-img">
          <img src={section.featured.image} alt={section.featured.name} />
        </div>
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


export default function AttendeeHome() {
  const navigate = useNavigate();

  function handleOpenEvents(category) {
    // TODO: Wire up to Ziad's All Events route once React Router is added
    // Example: navigate(`/events?category=${category}`);
    console.log("Navigate to All Events with filter:", category);
  }

  function handle_logout(){
    //Logout handling

    navigate('/login');
  }

  return (
    <div className="page-wrapper">
      <Navbar
        userAvatar="https://placehold.co/60x60/111111/FFFFFF?text=LH"
        onOpenEvents={handleOpenEvents}
      />

      <main className="content-container">
        <HeroBanner
          userName="Lewis"
          onOpenCategory={handleOpenEvents}
        />

        {EVENT_SECTIONS.map((section) => (
          <CategorySection
            key={section.id}
            section={section}
            onViewAll={() => handleOpenEvents(section.id)}
          />
        ))}

        <footer className="page-footer">
          <button className="logout-btn" onClick={handle_logout}>Log out</button>
        </footer>
      </main>
    </div>
  );
}