
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import EventCard from "./components/event_card";
import "../../../attendee-app/src/ziad-all-events/all_events.css";
import "../shared/global.css";
import Navbar from "../shared/Components";

const API_URL = "http://localhost:3000/event";

export default function AllEventsOrg() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Determine whether to display past or future events.
    const period = searchParams.get("period") === "past"
        ? "past"
        : "future";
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
    // Filter events according to the URL parameter.
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const displayedEvents = events.filter(event => {
        const eventDate = new Date(`${event.date}T00:00:00`);

        if (Number.isNaN(eventDate.getTime())) {
            return false;
        }

        if (period === "past") {
            return eventDate < today;
        }

        return eventDate >= today;
    });
    const handleEdit = (event) => {
        navigate(`/events/${event._id}/edit`);
    };
    const handleAnalytics = (event) => {
        navigate(`/events/${event._id}/analytics`);
    };

    return (
        <>
            <Navbar />

            <div className="all-events-page">
                <div className="all-events-header">
                    <h1>
                        {period === "past" ? "Past Events" : "Upcoming Events"}
                    </h1>
                    <p>
                        {period === "past"
                            ? "Explore events that have already taken place."
                            : "Discover and book upcoming events."}
                    </p>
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
                    <>
                        <div className="events-results-header">
                            <p>
                                {displayedEvents.length} event
                                {displayedEvents.length !== 1 ? "s" : ""} found
                            </p>
                        </div>

                        {displayedEvents.length > 0 ? (
                            <div className="events-grid">
                                {displayedEvents.map(event => (
                                    <EventCard
                                        key={event._id}
                                        event={event}
                                        onEdit={handleEdit}
                                        onAnalytics={handleAnalytics}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="no-events">
                                <h3>No events found</h3>
                                <p>
                                    There are no {period === "past"
                                        ? "past"
                                        : "upcoming"} events.
                                </p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}