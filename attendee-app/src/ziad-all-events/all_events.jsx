import {useEffect, useMemo, useState} from "react";
import {useNavigate, useSearchParams} from "react-router";
import EventCard from "./components/event_card";
import "./all_events.css";
import "../shared/global.css";
import Navbar from "../shared/Components";

// Express API endpoint that returns events stored in MongoDB.
const API_URL = "http://localhost:3000/event";

const categories = [
    "All",
    "Concert",
    "Conference",
    "Sports",
    "Theater",
    "Exhibition",
    "Festival",
];

// Get the lowest ticket price for an event.
function getMinimumPrice(event) {
    if (!event.tickets || event.tickets.length === 0) {
        return null;
    }

    return Math.min(...event.tickets.map(ticket => Number(ticket.price)));
}


function AllEvents(){
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    // Storing the events received from the backend
    const [events, setEvents] = useState([]);

    // Tracking the API loading and failure states
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Storing the user's selected filters
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [selectedDate, setSelectedDate] = useState("All");
    const [selectedPrice, setSelectedPrice] = useState("All");
    const [sortOption, setSortOption] = useState("date");

    // Controling the visibility of the filters section
    const [showFilters, setShowFilters] = useState(false);

    // Reading the category from the url /all-events?category=Concert
    useEffect(() => {
        const categoryFromUrl = searchParams.get("category");

        if (categoryFromUrl && categories.some(category => category.toLowerCase() === categoryFromUrl.toLowerCase())){
            // Automatically apply the filter
            setSelectedCategory(categories.find(category => category.toLowerCase() === categoryFromUrl.toLowerCase()));
        } else{
            // No Query Parameter means show all categories
             setSelectedCategory("All");
        }
    }, [searchParams]);

    // Fetching events from the backend when page state is loading
    useEffect(() => {
        const fetchEvents = async () => {
            try{
                setLoading(true);
                setError("");

                const response = await fetch(API_URL);

                // Handle unsuccessful HTTP responses
                if (!response.ok) {
                    throw new Error("Failed to fetch events.");
                }

                const data = await response.json();

                // Making sure the API returns an array
                if (!Array.isArray(data)) {
                    throw new Error("Invalid events response.");
                }

                setEvents(data);
            } catch (err){
                console.error("Error fetching events:", err);
                setError("Unable to load events. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    // Applying search, category, date and price filters
    const filteredEvents = useMemo(() => {
        let result = [...events];

        // Search can be by event title, category, venue, or city.
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();

            result = result.filter(event =>
                event.title?.toLowerCase().includes(query) ||
                event.category?.toLowerCase().includes(query) ||
                event.location?.venue?.toLowerCase().includes(query) ||
                event.location?.city?.toLowerCase().includes(query)
            );
        }

        // Applying the selected category
        if (selectedCategory !== "All") {
            result = result.filter(
                event => event.category === selectedCategory
            );
        }

        // Applying the selected date filter
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (selectedDate !== "All") {
            result = result.filter(event => {
                const eventDate = new Date(`${event.date}T00:00:00`);

                if (Number.isNaN(eventDate.getTime())) {
                    return false;
                }

                if (selectedDate === "Today") {
                    return eventDate.getTime() === today.getTime();
                }

                if (selectedDate === "This Week") {
                    const nextWeek = new Date(today);
                    nextWeek.setDate(today.getDate() + 7);

                    return eventDate >= today && eventDate < nextWeek;
                }

                if (selectedDate === "This Month") {
                    return (
                        eventDate.getMonth() === today.getMonth() &&
                        eventDate.getFullYear() === today.getFullYear() &&
                        eventDate >= today
                    );
                }

                if (selectedDate === "Upcoming") {
                    return eventDate >= today;
                }

                return true;
            });
        }

        // Applying the selected minimum-ticket-price filter
        if (selectedPrice !== "All") {
            result = result.filter(event => {
                const price = getMinimumPrice(event);

                // Events without ticket prices are excluded from price filters.
                if (price === null) {
                    return false;
                }

                if (selectedPrice === "Free") {
                    return price === 0;
                }

                if (selectedPrice === "Under 200") {
                    return price > 0 && price < 200;
                }

                if (selectedPrice === "200 - 500") {
                    return price >= 200 && price <= 500;
                }

                if (selectedPrice === "Above 500") {
                    return price > 500;
                }

                return true;
            });
        }

        // Sorting the filtered events according to the selected option
        result.sort((a, b) => {
            if (sortOption === "date") {
                return new Date(a.date) - new Date(b.date);
            }

            if (sortOption === "price-low") {
                return (
                    (getMinimumPrice(a) ?? Infinity) -
                    (getMinimumPrice(b) ?? Infinity)
                );
            }

            if (sortOption === "price-high") {
                return (
                    (getMinimumPrice(b) ?? -Infinity) -
                    (getMinimumPrice(a) ?? -Infinity)
                );
            }

            if (sortOption === "name") {
                return (a.title || "").localeCompare(b.title || "");
            }

            return 0;
        });

        return result;
    }, [
        events,
        searchQuery,
        selectedCategory,
        selectedDate,
        selectedPrice,
        sortOption
    ]);

    // Clearing all filters
    const resetFilters = () => {
        setSearchQuery("");
        setSelectedCategory("All");
        setSelectedDate("All");
        setSelectedPrice("All");
        setSortOption("date");

        // Removing the query parameter also removes automatic category filtering.
        navigate("/all-events");
    };

    // Navigating to the event details page and pass the selected event
    const handleViewDetails = event => {
        navigate(`/events/${event._id}`, {
            state: { event }
         });
    }

    return(
        <>
                <Navbar />
        <div className="all-events-page">
            {/* Page Header */ }
            <div className="all-events-header">
                <h1>Explore Events</h1>
                <p>Discover and book events that match your interests.</p>
            </div>

            {/* Search Input */}
            <div className="events-search-container">
                <input type="text" placeholder="Search events, venues, or cities..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}/>
            </div>

            {/* Category Selection */}
            <div className="events-category-list">
                {
                    categories.map(category => (
                        <button key={category} className={selectedCategory === category? "active": ""} onClick={
                            () => {
                                setSelectedCategory(category);

                                // Keeping the url synchronized witht the selected category
                                if (category === "All"){
                                    navigate("/all-events");
                                } else{
                                    navigate(`/all-events?category=${encodeURIComponent(category)}`);
                                }
                            }
                        }>{category}</button>
                    ))
                }
            </div>

            {/* Filter and Sorting Control */}
            <div className="events-toolbar">
                <button className="filter-toggle-button" onClick={() => setShowFilters(!showFilters)}>{showFilters ? "Hide Filters" : "Show Filters"}</button>

                <div className="events-sort">
                    <label htmlFor="sort-events">Sort by:</label>

                    <select
                        id="sort-events"
                        value={sortOption}
                        onChange={e => setSortOption(e.target.value)}
                    >
                        <option value="date">Date</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                        <option value="name">Name</option>
                    </select>
                </div>
            </div>

            {/* Filter Options appear when show filters is clicked */}
            {showFilters && (
                <div className="events-filters">
                    <div className="filter-group">
                        <label htmlFor="date-filter">Date</label>

                        <select
                            id="date-filter"
                            value={selectedDate}
                            onChange={e => setSelectedDate(e.target.value)}
                        >
                            <option value="All">All Dates</option>
                            <option value="Today">Today</option>
                            <option value="This Week">This Week</option>
                            <option value="This Month">This Month</option>
                            <option value="Upcoming">Upcoming</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <select
                            id="price-filter"
                            value={selectedPrice}
                            onChange={e => setSelectedPrice(e.target.value)}
                        >
                            <option value="All">All Prices</option>
                            <option value="Free">Free</option>
                            <option value="Under 200">Under 200</option>
                            <option value="200 - 500">200 - 500</option>
                            <option value="Above 500">Above 500</option>
                        </select>
                    </div>

                    {/* Reset every filter at once. */}
                    <button
                        className="reset-filters-button"
                        onClick={resetFilters}
                    >
                        Reset Filters
                    </button>
                </div>
            )}

            {/* Show loading while the API request is running. */}
            {loading && (
                <div className="events-loading">
                    <div className="loading-spinner"></div>
                    <p>Loading events...</p>
                </div>
            )}

            {/* Display an error if the API request fails. */}
            {!loading && error && (
                <div className="events-error">
                    <p>{error}</p>
                    <button onClick={() => window.location.reload()}>
                        Try Again
                    </button>
                </div>
            )}

            {/* Display events after they have been fetched and filtered. */}
            {!loading && !error && (
                <>
                    <div className="events-results-header">
                        <h2>
                            {selectedCategory === "All"
                                ? "All Events"
                                : `${selectedCategory} Events`}
                        </h2>

                        <p>
                            {filteredEvents.length} event
                            {filteredEvents.length !== 1 ? "s" : ""} found
                        </p>
                    </div>

                    {filteredEvents.length > 0 ? (
                        <div className="events-grid">
                            {filteredEvents.map(event => (
                                <EventCard
                                    key={event._id}
                                    event={event}
                                    onViewDetails={handleViewDetails}
                                />
                            ))}
                        </div>
                    ) : (
                        // Show this when no event matches the selected filters.
                        <div className="no-events">
                            <h3>No events found</h3>
                            <p>
                                Try changing your search or removing some filters.
                            </p>

                            <button onClick={resetFilters}>
                                Clear Filters
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
        </>
    );
}

export default AllEvents;


