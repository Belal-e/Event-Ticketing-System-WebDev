import type {Event} from "../../../../data_models/models/event";
import "./event_card.css";


type EventCardProps = {event: Event, isFavorite: boolean, onToggleFavorite?: () => void, onViewDetails: () => void};

function formatEventDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function formatEventTime(time: string) {
    const [hours, minutes] = time.split(":").map(Number);

    return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
}

function EventCard({event, isFavorite, onToggleFavorite, onViewDetails}: EventCardProps){
    return (
        <article className="event-card">
           <div className="event-card-image">
            <img src={event.image || "/assets/default_event.png"} alt={event.title} onError={(e) => {
        e.currentTarget.src = "/assets/default_event.png";
    }}/>
            <span className="event-category">{event.category}</span>
            <button className={`favorite-button ${isFavorite ? "active" : ""}`} aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                onClick={onToggleFavorite} disabled={!onToggleFavorite} type="button">
            {isFavorite ? "♥" : "♡"}</button>
            
           </div>
           <div className="event-card-content">
            <h3 className="event-title">{event.title}</h3>
            <div>
                <div className="event-info">
                    <span className="info-icon">📅</span>
                    <span>{formatEventDate(event.date)} • {formatEventTime(event.startTime)}</span>
                </div>

                <div className="event-info">
                    <img className="info-icon" src="/assets/location_pin.png" alt=""/>
                    <span>{event.location.venue}</span>
                </div>

                <div className="event-card-footer">
                    <span className="event-price">{event.price} EGP</span>
                    <button className="details-button" type="button" onClick={onViewDetails}>
                        View Details <span>→</span>
                    </button>
                </div>
            </div>
           </div>
        </article>
    );
}

export default EventCard;