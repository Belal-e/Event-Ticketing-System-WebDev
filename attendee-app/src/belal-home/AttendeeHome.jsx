import { useNavigate } from "react-router";
import "../shared/global.css";
import "./AttendeeHome.css";
import Navbar from "../shared/Components";

import {useEffect, useState} from "react";

// const EVENT_SECTIONS = [
//   {
//     id: "concerts",
//     title: "Top Concerts",
//     featured: {
//       name: "Saad El Oud",
//       date: "Nov 21",
//       time: "8:00 PM",
//       venue: "Cairo Jazz Club",
//       image: "/events/saadeloud.png",
//     },
//     subEvents: [
//       {
//         id: 1,
//         name: "RB Symphonic",
//         image: "/events/rbtul8te.png",
//       },
//       {
//         id: 2,
//         name: "Saint Levant",
//         image: "/events/stlevant.jpg",
//       },
//     ],
//   },
//   {
//     id: "sports",
//     title: "Top Sports",
//     featured: {
//       name: "Al Ahly v. Zamalek FC",
//       date: "Nov 30",
//       time: "9:00 PM",
//       venue: "Cairo Intl. Stadium",
//       image: "/events/ahlyzamalekimages.jpg",
//     },
//     subEvents: [
//       {
//         id: 3,
//         name: "Abu Dhabi GP",
//         image: "/events/f1.png",
//       },
//       {
//         id: 4,
//         name: "EGY vs ALG",
//         image: "/events/egpalg.png",
//       },
//     ],
//   },
//   {
//     id: "standup",
//     title: "Top Stand-up",
//     featured: {
//       name: "Taha Desouky",
//       date: "Dec 05",
//       time: "8:00 PM",
//       venue: "Movenpick Theatre",
//       image: "/events/azefm.png",
//     },
//     subEvents: [
//       {
//         id: 5,
//         name: "Max Amini",
//         image: "/events/bm.png",
//       },
//       {
//         id: 6,
//         name: "Ahmed Amin",
//         image: "/events/aam.png",
//       },
//     ],
//   },
// ];



function HeroBanner({ userName, onOpenCategory }) {
  return (
    <section className="hero-card">
      <div className="hero-left">
        <span className="greeting-pill">Hi {userName}</span>
        <h1>Where will your next memory be?</h1>
      </div>

      <div className="hero-right">
        <a className="cat-btn" href="/all-events?category=Concert">
          <span>Search Concerts</span>
          <span>🎤</span>
        </a>
        <a className="cat-btn" href="/all-events?category=Sports">
          <span>Search Sports</span>
          <span>⚽</span>
        </a>
        <a className="cat-btn" href="/all-events?category=Theater">
          <span>Search Stand-up</span>
          <span>🎙️</span>
        </a>
      </div>
    </section>
  );
}

function CategorySection({ section, onViewAll, onSelectEvent }) {
  return (
    <section className="category-section">
      <div className="section-header">
        <h3>{section.title}</h3>
        <div className="header-line"></div>
        <button className="view-all-btn" onClick={onViewAll}>
          View all
        </button>
      </div>

      {section.featured && (
        <div
          className="featured-card"
          role="button"
          tabIndex={0}
          style={{ cursor: "pointer" }}
          onClick={() => onSelectEvent(section.featured)}
          onKeyDown={(e) => e.key === "Enter" && onSelectEvent(section.featured)}
        >
          <div className="featured-info">
            <h4>{section.featured.name}</h4>
            <div className="featured-meta">
              <p>{section.featured.date}</p>
              <p>{section.featured.time}</p>
              <p>{section.featured.venue}</p>
            </div>
          </div>
          <div className="featured-img">
            <img
              src={section.featured.image}
              alt={section.featured.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src =
                  "https://placehold.co/600x400/111111/FFFFFF?text=Tickety";
              }}
            />
          </div>
        </div>
      )}

      <div className="sub-cards-grid">
        {section.subEvents.map((event) => (
          <div
            className="sub-card"
            key={event.id}
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onClick={() => onSelectEvent(event)}
            onKeyDown={(e) => e.key === "Enter" && onSelectEvent(event)}
          >
            <img
              src={event.image}
              alt={event.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src =
                  "https://placehold.co/600x400/111111/FFFFFF?text=Tickety";
              }}
            />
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
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("http://localhost:3000/attendee-homepage")
      .then((res) => {
        if (!res.ok) throw new Error("Server error");
        return res.json();
      })
      .then((data) => setSections(data))
      .catch((err) => console.error("Failed to fetch home events:", err))
      .finally(() => setLoading(false));

    const token = localStorage.getItem("token");
    if (token) {
      fetch("http://localhost:3000/attendee-homepage/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => {
          if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("token");
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then((data) => {
          if (data) setUser(data);
        })
        .catch((err) => console.error("Failed to fetch user:", err));
    }
  }, []);

    const CATEGORY_QUERY_MAP = {
    concerts: "Concert",
    sports: "Sports",
    standup: "Theater",
    all: "All",
  };

  // function handleOpenEvents(category = "all") {
  //   const mapped = CATEGORY_QUERY_MAP[category] || "All";
  //   const query =
  //     mapped === "All" ? "" : `?category=${encodeURIComponent(mapped)}`;
  //   navigate(`/all-events${query}`);
  // }

  function handleOpenEventDetails(event) {
  if (!event?.id) return;
  navigate(`/events/${event.id}/edit`, {
    state: { event: event.fullEvent || null },
  });
}
  function handle_logout() {
    localStorage.removeItem("token");
    navigate("/login");
  }

  const displayName = user?.firstName || "Guest";
  const initials =
    `${user?.firstName?.[0] || ""}${user?.lastName?.[0] || ""}`.toUpperCase() ||
    "U";
  const avatarUrl =
    user?.profileImage ||
    `https://placehold.co/60x60/111111/FFFFFF?text=${initials}`;

  return (
    <div className="page-wrapper">
      <Navbar userAvatar={avatarUrl} onOpenEvents={handleOpenEvents} />
      <main className="content-container">
        <HeroBanner userName={displayName} onOpenCategory={handleOpenEvents} />

       {loading ? (
          <p style={{ textAlign: "center" }}>Loading events...</p>
        ) : (
          sections.map((section) => (
            <CategorySection
              key={section.id}
              section={section}
              onViewAll={() => handleOpenEvents(section.id)}
              onSelectEvent={handleOpenEventDetails}
            />
          ))
        )}

        <footer className="page-footer">
          <button className="logout-btn" onClick={handle_logout}>Log out</button>
        </footer>
      </main>
    </div>
  );
}