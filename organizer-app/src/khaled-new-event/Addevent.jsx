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

async function handle_submission(e, navigate, setError, setIsSaving){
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

        data.price = Number(data.price);
        data.totalTickets = Number(data.totalTickets);

        if (!Number.isFinite(data.price) || data.price < 0) {
            throw new Error("Ticket price must be zero or greater.");
        }

        if (!Number.isInteger(data.totalTickets) || data.totalTickets < 1) {
            throw new Error("Available tickets must be a positive whole number.");
        }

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
        <form className="add-event-form" id = "addeventform" onSubmit={(e) => handle_submission(e, navigate, setError, setIsSaving)}>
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
                    <label>
                        <h3>Ticket price</h3>
                        <input type="number" inputMode="numeric" pattern="[0-9]*" name = 'price' placeholder='Price / Ticket' required min="0" step="0.01"/>
                    </label>
                    <label>
                        <h3>Available Tickets</h3>
                        <input type="number" inputMode="numeric" pattern="[0-9]*" name = 'totalTickets' placeholder='Number of Available Tickets' min="1" step="1" required/>
                    </label>
                </div>
            </div>
            <div className="location-section">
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