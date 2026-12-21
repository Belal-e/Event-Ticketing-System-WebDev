import "./event_card.css";

// Converting the date from YYYY-MM-DD into a readable date.
function formatEventDate(dateString) {
    if (!dateString) {
        return "Date not available";
    }

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return "Date not available";
    }

    return date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// Converting 24-hour time (HH:mm) into readable 12-hour format.
function formatEventTime(timeString) {
    if (!timeString) {
        return "Time not available";
    }

    const parts = String(timeString).trim().match(/^(\d{1,2}):(\d{2})/);
    if (!parts) {
        return timeString;
    }

    const hours24 = Number(parts[1]);
    const minutes = parts[2];
    const period = hours24 >= 12 ? "PM" : "AM";
    const hours12 = hours24 % 12 || 12;

    return `${hours12}:${minutes} ${period}`;
}

// Converting a 24-hour time (18:30) into 12-hour time (6:30 PM).
function formatEventTime(time) {
    if (!time) {
        return "Time not available";
    }

    const [hours, minutes = "00"] = time.split(":");
    const hour = Number(hours);

    if (Number.isNaN(hour)) {
        return "Time not available";
    }

    return `${hour % 12 || 12}:${minutes} ${hour >= 12 ? "PM" : "AM"}`;
}

// Find the cheapest ticket available for this event.
function getMinimumPrice(event) {
    if (!event.tickets || event.tickets.length === 0) {
        return null;
    }

    return Math.min(...event.tickets.map(ticket => Number(ticket.price)));
}


function EventCard({event, onViewDetails}){
    // Get the cheapest ticket price to display on the card.
    const minimumPrice = getMinimumPrice(event);

    return (
        <div className="event-card">
            {/* Event image from the database. Use a fallback if it is missing. */}
            <div className="event-card-image-container">
                <img
                    src={event.image || "/assets/default_event.png"}
                    alt={event.title || "Event"}
                    className="event-card-image"
                    onError={e => {
                        // Prevent a broken image from appearing.
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/assets/default_event.png";
                    }}
                />

                {/* Display the event category on top of the image. */}
                <span className="event-card-category">
                    {event.category || "Event"}
                </span>
            </div>

            {/* Event Information */}
            <div className="event-card-content">

                <h3 className="event-card-title">
                    {event.title || "Untitled Event"}
                </h3>

                {/* Date and time */}
                <div className="event-card-info">
                    <div className="event-card-info-item">
                        <span className="event-card-info-label">Date</span>
                        <span>{formatEventDate(event.date)}</span>
                    </div>

                    <div className="event-card-info-item">
                        <span className="event-card-info-label">Time</span>
                        <span>{formatEventTime(event.time)}</span>
                    </div>
                </div>

                {/* Venue and city */}
                <div className="event-card-location">
                    <span className="event-card-info-label">Location</span>

                    <p>
                        {event.location?.venue || "Venue not available"}
                        {event.location?.city
                            ? `, ${event.location.city}`
                            : ""}
                    </p>
                </div>

                {/* Card footer containing the starting price and details button. */}
                <div className="event-card-footer">
                    <div className="event-card-price">
                        <span className="event-card-info-label">
                            Starting from
                        </span>

                        {minimumPrice === null ? (
                            <strong>Price unavailable</strong>
                        ) : minimumPrice === 0 ? (
                            <strong>Free</strong>
                        ) : (
                            <strong>{minimumPrice} EGP</strong>
                        )}
                    </div>

                    {/* Pass the selected event to the parent page for navigation. */}
                    <button
                        className="event-card-details-button"
                        onClick={() => onViewDetails(event)}
                    >
                        View Details
                    </button>
                </div>
            </div>    
        </div>
    );
}

export default EventCard;