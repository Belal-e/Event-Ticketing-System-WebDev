import {useMemo, useState} from "react";

import type {Event} from "../../../data_models/models/event";
import type { Favorite } from "../../../data_models/models/favorite";
import eventsData from "../../../data_models/data/events.json";
import usersData from "../../../data_models/data/users.json";
import favoritesData from "../../../data_models/data/favorites.json";

import EventCard from "./components/event_card";
import "./all_events_page.css";

// Array of events
const events: Event[] = eventsData as Event[];

// Array of favorites (one record per user and event)
const favorites: Favorite[] = favoritesData as Favorite[];

// Temporary: replace with the logged-in user once login is added (null = guest)
const currentUser = usersData.find((user) => user._id === "USR003") ?? null;

// Only attendees (Customers) can save favorite events
const canFavorite = currentUser?.role === "Customer";

// Sort Options
type sortOption = "date" | "price-low" | "price-high" | "name";

// Categories
const categories = ["All", "Concert", "Conference", "Sports", "Theater", "Exhibition", "Festival"];
type dateFilter = "All" | "Today" | "This Week" | "This Month" | "Upcoming";
type priceFilter = "All" | "Free" | "Under 200" | "200-500" | "Above 500";


function AllEventsPage(){

    // State Management
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [selectedDate, setSelectedDate] = useState<dateFilter>("All");
    const [selectedPrice, setSelectedPrice] = useState<priceFilter>("All");
    const [sortOption, setSortOption] = useState<sortOption>("date");
    const [showFilters, setShowFilters] = useState(true);
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

    // Favorites of the current user only
    const [favoriteEvent, setFavoriteEvent] = useState<string[]>(
        currentUser
            ? favorites.filter((favorite) => favorite.userId === currentUser._id).map((favorite) => favorite.eventId)
            : []
    );

    // Add or remove an event from the current user's favorites
    const toggleFavorite = (eventId: string) => {
        setFavoriteEvent((previous) =>
            previous.includes(eventId)
                ? previous.filter((id) => id !== eventId)
                : [...previous, eventId]
        );
    };

    // Filtered Events
    const filteredEvents = useMemo(()=> {
        let result = [...events];

        // Allowing searching by event title, category or location
        if(searchQuery.trim()){  // Search bar is empty then ignore this part
            const query = searchQuery.toLowerCase();  // Case insensitive search

            result = result.filter((event) =>
                event.title.toLowerCase().includes(query) ||
                event.category.toLowerCase().includes(query) ||
                event.location.venue.toLowerCase().includes(query) ||
                event.location.city.toLowerCase().includes(query));
        }

        // Filter by Category
        if (selectedCategory !== "All") {
            result = result.filter(
                (event) => event.category === selectedCategory
            );
        }

        // Filter by Date
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const weekStart = new Date(today);
        const day = weekStart.getDay();
        weekStart.setDate(weekStart.getDate() - (day === 0 ? 6 : day - 1));

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);

        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

        if (selectedDate !== "All") {
            result = result.filter((event) => {
                const eventDate = new Date(event.date + "T00:00:00");

                switch (selectedDate) {
                    case "Today":
                        return eventDate.getTime() === today.getTime();

                    case "This Week":
                        return eventDate >= weekStart && eventDate < weekEnd;

                    case "This Month":
                        return eventDate >= monthStart && eventDate < monthEnd;

                    case "Upcoming":
                        return eventDate >= today;

                    default:
                        return true;
                }
            });
        }

        // Filter by Price
        if (selectedPrice !== "All") {
            result = result.filter((event) => {
                switch (selectedPrice) {
                    case "Free":
                        return event.price === 0;

                    case "Under 200":
                        return event.price > 0 && event.price < 200;

                    case "200-500":
                        return event.price >= 200 && event.price <= 500;

                    case "Above 500":
                        return event.price > 500;

                    default:
                        return true;
                }
            });
        }

        // Sort events
        switch (sortOption) {
            case "price-low":
                result.sort((a, b) => a.price - b.price);
                break;

            case "price-high":
                result.sort((a, b) => b.price - a.price);
                break;

            case "name":
                result.sort((a, b) => a.title.localeCompare(b.title));
                break;

            case "date":
                result.sort(
                    (a, b) =>
                        new Date(a.date + "T00:00:00").getTime() -
                        new Date(b.date + "T00:00:00").getTime()
                );
                break;
        }

        return result;
    }, [searchQuery, selectedCategory, selectedDate, selectedPrice, sortOption]);

    // Getting the organizer name for the popup
    const organizer = selectedEvent ? usersData.find((user) => user._id === selectedEvent.organizerId): undefined;

    return (
        <main className="all-events-page">
            <section className="all-events-header">
                <h1>All Events</h1>
            </section>

            <section className="events-search">
                <span className="search-icon" aria-hidden="true">⌕</span>
                <input
                        type="text"
                        placeholder="Search for events..."
                        aria-label="Search for events"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
            </section>

            <section className="events-toolbar">
                <div className="filter-controls">
                    <button type="button" className="filter-button" onClick={() => setShowFilters(!showFilters)}
                        aria-expanded={showFilters}>
                            ⚑ Filter <span>{showFilters ? "▴" : "▾"}</span>
                    </button>

                    {showFilters && (<>
                        <select aria-label="Filter by category" value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}>
                            {categories.map((category) => (
                                <option key={category} value={category}>
                                    Category: {category}
                                </option>
                            ))}
                        </select>

                        <select aria-label="Filter by date" value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value as dateFilter)}>
                            <option value="All">Date: All Dates</option>
                            <option value="Today">Date: Today</option>
                            <option value="This Week">Date: This Week</option>
                            <option value="This Month">Date: This Month</option>
                            <option value="Upcoming">Date: Upcoming</option>
                        </select>

                        <select aria-label="Filter by price" value={selectedPrice}
                            onChange={(e) => setSelectedPrice(e.target.value as priceFilter)}>
                            <option value="All">Price: All Prices</option>
                            <option value="Free">Price: Free</option>
                            <option value="Under 200">Price: Under 200 EGP</option>
                            <option value="200-500">Price: 200–500 EGP</option>
                            <option value="Above 500">Price: Above 500 EGP</option>
                        </select>
                    </>)}
                </div>

                <div className="events-sort">
                    <label htmlFor="sort-events">Sort By:</label>
                    <select id="sort-events" value={sortOption}
                            onChange={(e) => setSortOption(e.target.value as sortOption)}>

                            <option value="date">Most Recent</option>
                            <option value="name">Name</option>
                            <option value="price-low">Price: Low to High</option>
                            <option value="price-high">Price: High to Low</option>
                    </select>
                </div>
            </section>

            <section className="events-section">
                {filteredEvents.length > 0 ? (
                    <div className="events-grid">
                        {filteredEvents.map((event) => (
                            <EventCard
                                key={event._id}
                                event={event}
                                isFavorite={favoriteEvent.includes(event._id)}
                                onToggleFavorite={canFavorite ? () => toggleFavorite(event._id) : undefined}
                                onViewDetails={() => setSelectedEvent(event)}
                            />
                        ))}
                    </div>
                ): (
                    <div className="no-events">
                        <img className="no-events-image" src="/assets/no_events.png" alt="No events found"/>
                        <button type="button" className="browse-all-events-button" onClick={() => {
                            setSearchQuery("");
                            setSelectedCategory("All");
                            setSelectedDate("All");
                            setSelectedPrice("All");
                        }}>Browse All Events<span>→</span></button>
                    </div>
                )}
            </section>

            {/* Event Details Popup*/}
            {selectedEvent && (
                <div className="event-modal-overlay" onClick={() => setSelectedEvent(null)}>
                    <div className="event-modal" role="dialog" aria-modal= "true" aria-labelledby="event-modal-title"
                    onClick={(e) => e.stopPropagation()}>
                        <img className="event-modal-image" src={selectedEvent.image || "/assets/default_event.png"} alt={selectedEvent.title}
                        onError={(e) => {
                        e.currentTarget.src = "/assets/default_event.png";}}/>
                        <button type= "button" className="event-modal-close" onClick={() => setSelectedEvent(null)} aria-label="Close popup">×</button>
                        <span className="event-modal-category">{selectedEvent.category}</span>
                        <h2 id="event-modal-title">{selectedEvent.title}</h2>
                        <p className="event-modal-description">{selectedEvent.description}</p>
                        <div className="event-modal-details">
                            <p><strong>Location:</strong> {selectedEvent.location.venue}</p>
                            <p><strong>Address:</strong> {selectedEvent.location.address}</p>
                            <p><strong>City:</strong> {selectedEvent.location.city}</p>
                            <p><strong>Date:</strong> {" "}{new Date(selectedEvent.date + "T00:00:00").toLocaleDateString()}</p>
                            <p><strong>Time:</strong> {selectedEvent.startTime} – {selectedEvent.endTime}</p>
                            <p><strong>Ticket Price:</strong> {selectedEvent.price} EGP</p>
                            <p><strong>Organizer:</strong>{" "}{organizer? `${organizer.firstName} ${organizer.lastName}`: "Unknown"}</p>
                        </div>
                        <button type="button" className="event-modal-book-button" onClick={() => {}}>Book Ticket →</button>
                    </div>
                </div>
            )}
        </main>
    );

}

export default AllEventsPage;