
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import EventCard from "./components/event_card";
import "../../../attendee-app/src/ziad-all-events/all_events.css";
import "../shared/global.css";
import Navbar from "../shared/Components";

const API_URL = "http://localhost:3000/event";

export default function AllEventsOrg() {
    const navigate = useNavigate();

    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch events from the backend.
    useEffect(() => {
        const fetchEvents = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(API_URL);

                if (!response.ok) {
                    throw new Error("Failed to fetch events.");
                }

                const data = await response.json();

                if (!Array.isArray(data)) {
                    throw new Error("Invalid events response.");
                }

                setEvents(data);
            } catch (err) {
                console.error("Error fetching events:", err);
                setError("Unable to load events. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    // Navigate to the selected event's details page.
    const handleEdit = (event) => {
        navigate(`/events/${event._id}/edit`);
    };

    return (
        <>
            <Navbar />

            <div className="all-events-page">
                <div className="all-events-header">
                    <h1>Explore Events</h1>
                    <p>Discover and book events that match your interests.</p>
                </div>

                {/* Loading state */}
                {loading && (
                    <div className="events-loading">
                        <div className="loading-spinner"></div>
                        <p>Loading events...</p>
                    </div>
                )}

                {/* Error state */}
                {!loading && error && (
                    <div className="events-error">
                        <p>{error}</p>
                        <button onClick={() => window.location.reload()}>
                            Try Again
                        </button>
                    </div>
                )}

                {/* Event cards */}
                {!loading && !error && (
                    events.length > 0 ? (
                        <div className="events-grid">
                            {events.map(event => (
                                <EventCard
                                    key={event._id}
                                    event={event}
                                    onEdit={handleEdit}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="no-events">
                            <h3>No events available</h3>
                            <p>Check back later for upcoming events.</p>
                        </div>
                    )
                )}
            </div>
        </>
    );
}