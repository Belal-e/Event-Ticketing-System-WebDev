import './addevent.css';
import '../shared/global.css'
import { Link } from 'react-router';
import backicon from '../../../shared/imgs/back.png'
import plusimg from '.././assets/plus.png'
import { createNewEvent } from '../.././api.js';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import { Navbar } from '../fares-org-home/OrganizerHome.jsx';

const categories = ['Concert', 'Conference', 'Sports', 'Theater', 'Exhibition', 'Festival'];

async function handle_submission(e, navigate, setError, setIsSaving, ticketTypes){
    e.preventDefault();
    setError("");
    setIsSaving(true);

    try{
        const form = e.currentTarget
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        let hour = Number(data.hour);
        const minute = Number(data.minute);
        const period = data.period;
        const location = {
            venue: data.venue,
            address: data.address,
            city: data.city,
        };

        delete data.venue;
        delete data.address;
        delete data.city;
        data.location = location;

        if (period === "PM" && hour !== 12) {
            hour += 12;
        } else if (period === "AM" && hour === 12) {
            hour = 0;
        }

        data.time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
        delete data.hour;
        delete data.minute;
        delete data.period;

        if (formData.get("image")?.size) {
            data.image = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(formData.get("image"));
            });
        }
        else {
            data.image = "";
        }

        if (!ticketTypes.length) {
            throw new Error("Add at least one ticket type.");
        }

        const tickets = ticketTypes.map((ticket) => ({
            name: String(ticket.name).trim(),
            price: Number(ticket.price),
            totalSeats: Number(ticket.quantity),
            availableSeats: Number(ticket.quantity),
            bookedSeats: 0,
        }));

        if (tickets.some(ticket => !ticket.name)) {
            throw new Error("Every ticket type needs a name.");
        }

        if (tickets.some(ticket => !Number.isFinite(ticket.price) || ticket.price < 0)) {
            throw new Error("Ticket prices must be zero or greater.");
        }

        if (tickets.some(ticket => !Number.isInteger(ticket.totalSeats) || ticket.totalSeats < 1)) {
            throw new Error("Ticket quantities must be positive whole numbers.");
        }

        data.tickets = tickets;

        const response = await createNewEvent(data);

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("token");
            navigate("/login", { replace: true });
            return;
        }

        if (!response.ok) {
            const message = await response.json();
            setError(message.error || "The event could not be created.");
            return;
        }
        form.reset();
        navigate('/home')
    }
    catch (error) {
        setError(error.message || "The event could not be created.");
    }
    finally {
        setIsSaving(false);
    }
}

function Toolbar({ formId, isSaving }) {
    return (
    <div className="toolbar">
        <div className='backsection'>
            <Link to = "/home" className='backbutton'>  <img src={backicon} className='backicon'/>   </Link>
            <h1>Create New Event</h1>
        </div>
        <button type='submit' form={formId} className='savebtn' disabled={isSaving}>
            {isSaving ? "Saving..." : "Save"}
        </button>
    </div>
    );
}

function Form_structure({ navigate, setIsSaving }) {
    const today = new Date();
    const [error, setError] = useState("");
    const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const [location, setLocation] = useState({
        venue: '',
        address: '',
        city: '',
    });
    const [ticketTypes, setTicketTypes] = useState([
        { id: 1, name: 'General Admission', price: '', quantity: 1 }
    ]);

    function updateTicketType(id, field, value) {
        setTicketTypes(current => current.map(ticket =>
            ticket.id === id ? { ...ticket, [field]: value } : ticket
        ));
    }

    function addTicketType() {
        setTicketTypes(current => [
            ...current,
            { id: Date.now(), name: '', price: '', quantity: '' }
        ]);
    }

    function removeTicketType(id) {
        setTicketTypes(current => current.length === 1
            ? current
            : current.filter(ticket => ticket.id !== id)
        );
    }

    const mapAddress = [location.venue, location.address, location.city]
        .filter(Boolean)
        .join(', ');
    const mapQuery = mapAddress || 'Cairo, Egypt';
    const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`;

    function updateLocation(field, value) {
        setLocation(current => ({ ...current, [field]: value }));
    }

    return(
        <>
        {error && <p className="form-error" role="alert">{error}</p>}
        <form className="add-event-form" id = "addeventform" onSubmit={(e) => handle_submission(e, navigate, setError, setIsSaving, ticketTypes)}>
            <div className = "img-input-area">
                <label id='imagelabel' htmlFor=''>
                    <h3>Image</h3>
                    <input name='image' type='file' accept="image/png, image/jpeg, image/jpg"/>
                </label>
            </div>
            <div className = 'input-row'>
                <label>
                    <h3>Name</h3>
                    <input type = 'text' name = 'title' placeholder='Name' required/>
                </label>
                <label>
                    <h3>Category</h3>
                    <select className="category-select" name="category" defaultValue="" required>
                        <option value="" disabled>Select a category</option>
                        {categories.map(category => (
                            <option key={category} value={category}>{category}</option>
                        ))}
                    </select>
                </label>
            </div>
            <div className = 'input-row'>
                <label>
                    <h3>Description</h3>
                    <textarea name = 'description' placeholder='Description' required/>
                </label>
                <div id = 'dateprice'>
                    <h3>Date & Time</h3>
                    <label>
                        <h3>Date</h3>
                        <input
                            type="date"
                            name="date"
                            min={todayString}
                            aria-describedby="date-error"
                            required
                        />
                    </label>
                    <label>
                        <h3>Time</h3>
                        <div className="date-row">
                            <input
                                className="timepill"
                                type="number"
                                name="hour"
                                min="1"
                                max="12"
                                step="1"
                                defaultValue="12"
                                aria-label="Hour"
                                required
                            />

                            <span id="time-colon">:</span>

                            <input
                                className="timepill"
                                type="number"
                                name="minute"
                                min="0"
                                max="59"
                                step="1"
                                defaultValue="00"
                                
                                aria-label="Minute"
                                required
                            />

                            <select className="timepill" name="period">
                                <option>PM</option>
                                <option>AM</option>
                            </select>
                        </div>
                    </label>
                </div>
            </div>
            <section className="ticket-types-section" aria-labelledby="ticket-types-heading">
                <div className="ticket-types-header">
                    <h3 id="ticket-types-heading">Ticket Types</h3>
                    <button type="button" className="add-ticket-btn" onClick={addTicketType}>
                        + Add Ticket Type
                    </button>
                </div>
                {ticketTypes.map((ticket, index) => (
                    <div className="ticket-type-row" key={ticket.id}>
                        <label>
                            <h3>Type {index + 1}</h3>
                            <input
                                type="text"
                                value={ticket.name}
                                onChange={event => updateTicketType(ticket.id, 'name', event.target.value)}
                                placeholder="e.g. VIP, Regular"
                                required
                            />
                        </label>
                        <label>
                            <h3>Price</h3>
                            <input
                                type="number"
                                value={ticket.price}
                                onChange={event => updateTicketType(ticket.id, 'price', event.target.value)}
                                placeholder="Price"
                                min="0"
                                step="0.01"
                                required
                            />
                        </label>
                        <label>
                            <h3>Quantity</h3>
                            <input
                                type="number"
                                value={ticket.quantity}
                                onChange={event => updateTicketType(ticket.id, 'quantity', event.target.value)}
                                placeholder="Available tickets"
                                min="1"
                                step="1"
                                required
                            />
                        </label>
                        <button
                            type="button"
                            className="remove-ticket-btn"
                            onClick={() => removeTicketType(ticket.id)}
                            disabled={ticketTypes.length === 1}
                            aria-label={`Remove ${ticket.name || `ticket type ${index + 1}`}`}
                        >
                            Remove
                        </button>
                    </div>
                ))}
            </section>
            <div className="location-section">
                <h3 style={{marginTop: '20px', fontSize: '1.4rem'}}>Location</h3>
                <div className="location-fields">
                    <label>
                        <h3>Venue</h3>
                        <input
                            type="text"
                            name="venue"
                            placeholder="Venue name"
                            value={location.venue}
                            onChange={(event) => updateLocation('venue', event.target.value)}
                            required
                        />
                    </label>
                    <label>
                        <h3>Address</h3>
                        <input
                            type="text"
                            name="address"
                            placeholder="Street address"
                            value={location.address}
                            onChange={(event) => updateLocation('address', event.target.value)}
                            required
                        />
                    </label>
                    <label>
                        <h3>City</h3>
                        <input
                            type="text"
                            name="city"
                            placeholder="City"
                            value={location.city}
                            onChange={(event) => updateLocation('city', event.target.value)}
                            required
                        />
                    </label>
                </div>
                <iframe
                    className="location-map"
                    title="Google Maps location preview"
                    src={mapUrl}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                />
            </div>
        </form>
        </>
    );
}

export default function AddEvent() {
    const navigate = useNavigate()
    const [isSaving, setIsSaving] = useState(false);

    return (
    <div className='page-wrapper'>
        <Navbar/>
        <main className="add-event-panel">
            <Toolbar formId={'addeventform'} isSaving={isSaving}/>
            <img src={plusimg} id='plusimg'/>
            <Form_structure navigate={navigate} setIsSaving={setIsSaving} />
        </main>
    </div>);
}