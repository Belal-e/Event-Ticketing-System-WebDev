import './edit_event.css';
import '../shared/global.css';

import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import backicon from '../../../shared/imgs/back.png';
import plusimg from '.././assets/plus.png';
import { Navbar } from '../fares-org-home/OrganizerHome.jsx';

const categories = [
    'Concert',
    'Conference',
    'Sports',
    'Theater',
    'Exhibition',
    'Festival'
];

const API_URL = 'http://localhost:3000/event';


// Convert 24-hour time into the same hour/minute/period fields used in Add Event.
function convertTime(time) {
    if (!time) {
        return { hour: '07', minute: '00', period: 'PM' };
    }

    const [hours, minutes] = time.split(':');
    const number = Number(hours);

    return {
        hour: String(number % 12 || 12).padStart(2, '0'),
        minute: minutes || '00',
        period: number >= 12 ? 'PM' : 'AM'
    };
}


// Convert the date received from the backend into a date input value.
function convertDate(date) {
    if (!date) return '';

    return String(date).slice(0, 10);
}


// Convert an image file into Base64, just like Add Event.
function readImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read image.'));

        reader.readAsDataURL(file);
    });
}


function Toolbar({onDiscard, onDelete, isSaving, isDeleting}){
    return (
        <div className="edit-toolbar">
            {/* Go back to the organizer dashboard */}
            <button
                type="button"
                className="edit-back-btn"
                onClick={onDiscard}
            >
                <img src={backicon} alt="Back" />
            </button>

            <h2>Edit Event</h2>

            <div className= "edit-toolbar-actions">
                {/* Discard all changes */}
                <button
                    type="button"
                    className="edit-discard-btn"
                    onClick={onDiscard}
                >
                    Discard
                </button>

                {/* Ask for confirmation before deleting */}
                <button
                    type="button"
                    className="edit-delete-btn"
                    onClick={onDelete}
                    disabled={isDeleting || isSaving}
                >
                    Delete Event
                </button>

                 {/* Submit the form */}
                <button
                    type="submit"
                    form="editeventform"
                    className="edit-save-btn"
                    disabled={isSaving}
                >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>
        </div>
    );
}

function FormStructure({event, setEvent, ticketTypes, setTicketTypes, imagePreview, setImagePreview, selectedImage, setSelectedImage, onSubmit, isSaving}){

    const [error, setError] = useState('');
    const timeParts = convertTime(event.time);

    // Update an event field
    function handleChange(e){
        const { name, value } = e.target;

        setEvent(previous => ({
            ...previous,
            [name]: value
        }));
    }

    // Update a location field.
    function handleLocationChange(e) {
        const { name, value } = e.target;

        setEvent(previous => ({
            ...previous,
            location: {
                ...previous.location,
                [name]: value
            }
        }));
    }

    // Update the event time using the three time inputs.
    function handleTimeChange(name, value) {
        const current = convertTime(event.time);

        const updated = {
            ...current,
            [name]: value
        };

        let hours = Number(updated.hour);

        if (updated.period === 'PM' && hours !== 12) {
            hours += 12;
        }

        if (updated.period === 'AM' && hours === 12) {
            hours = 0;
        }

        setEvent(previous => ({
            ...previous,
            time: `${String(hours).padStart(2, '0')}:${updated.minute}`
        }));
    }

    // Update a ticket type.
    function updateTicket(index, field, value) {
        setTicketTypes(previous =>
            previous.map((ticket, i) =>
                i === index
                    ? { ...ticket, [field]: value }
                    : ticket
            )
        );
    }

    // Add another ticket type.
    function addTicket() {
        setTicketTypes(previous => [
            ...previous,
            {
                name: '',
                price: '',
                totalSeats: '',
                availableSeats: '',
                bookedSeats: 0
            }
        ]);
    }

    // Remove a ticket type.
    function removeTicket(index) {
        if (Number(ticketTypes[index].bookedSeats) > 0) {
        setError('Cannot remove a ticket type that already has bookings.');
        return;
    }

    setTicketTypes(previous =>
        previous.filter((_, i) => i !== index)
    );
    }

     // Select a new image and display its preview.
    function handleImageChange(e) {
        const file = e.target.files[0];

        if (!file) return;

        setSelectedImage(file);
        setImagePreview(URL.createObjectURL(file));
    }

    // Validate the form before saving.
    async function handleFormSubmit(e) {
        e.preventDefault();
        setError('');

        if (!event.title || !event.category || !event.date ||
            !event.time || !event.description) {
            setError('Please fill in all required event fields.');
            return;
        }

        if (!event.location.venue ||
            !event.location.address ||
            !event.location.city) {
            setError('Please complete the event location.');
            return;
        }

        if (ticketTypes.length === 0) {
            setError('Please add at least one ticket type.');
            return;
        }

        for (const ticket of ticketTypes) {
            const price = Number(ticket.price);
            const seats = Number(ticket.totalSeats);
            const booked = Number(ticket.bookedSeats || 0);

            if (!ticket.name || ticket.price === '' ||
                ticket.totalSeats === '') {
                setError('Please complete all ticket type fields.');
                return;
            }

            if (price < 0 || !Number.isFinite(price)) {
                setError('Ticket prices must be zero or greater.');
                return;
            }

            if (!Number.isInteger(seats) || seats <= 0) {
                setError('Ticket seats must be a positive whole number.');
                return;
            }

            if (seats < booked) {
                setError('Total seats cannot be less than already booked seats.');
                return;
            }
        }

        // Pass the form data to the parent component.
        await onSubmit(e, setError);
    }

    // Build the Google Maps preview.
    const mapQuery = encodeURIComponent(`${event.location.venue}, ${event.location.address}, ${event.location.city}`);

    // The form structure UI
    return (
        <form id= "editeventform" className="edit-event-form" onSubmit={handleFormSubmit}>
            {error && <p className="edit-form-error">{error}</p>}

            {/* Event Image */}
            <div className="edit-input-row">
                <label>Event Image</label>

                <div className="edit-image-container">
                    {imagePreview ? (
                        <img
                            src={imagePreview}
                            alt="Event preview"
                            className="edit-image-preview"
                        />
                    ) : (
                        <img src={plusimg} alt="Add event image" id="edit-plusimg" />
                    )}

                    <label htmlFor="eventImage" id="edit-imagelabel">
                        Change Image
                    </label>

                    <input
                        type="file"
                        id="eventImage"
                        accept="image/*"
                        onChange={handleImageChange}
                    />
                </div>
            </div>
            
            {/* Event title */}
            <div className="edit-input-row">
                <label htmlFor="title">Event Title</label>

                <input
                    type="text"
                    id="title"
                    name="title"
                    value={event.title}
                    onChange={handleChange}
                    required
                />
            </div>

            {/* Event category */}
            <div className="edit-input-row">
                <label htmlFor="category">Category</label>

                <select
                    id="category"
                    name="category"
                    value={event.category}
                    onChange={handleChange}
                    required
                >
                    <option value="">Select Category</option>

                    {categories.map(category => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>
            </div>

            {/* Event description */}
            <div className="edit-input-row">
                <label htmlFor="description">Description</label>

                <textarea
                    id="description"
                    name="description"
                    value={event.description}
                    onChange={handleChange}
                    required
                />
            </div>

            {/* Event date */}
            <div className="edit-input-row" id="edit-dateprice">
                <label htmlFor="date">Date</label>

                <input
                    type="date"
                    id="date"
                    name="date"
                    value={event.date}
                    onChange={handleChange}
                    required
                />
            </div>

            {/* Event time */}
            <div className="edit-input-row">
                <label>Time</label>

                <div className="edit-time-row">
                    <select
                        value={timeParts.hour}
                        onChange={e => handleTimeChange('hour', e.target.value)}
                    >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(hour => (
                            <option
                                key={hour}
                                value={String(hour).padStart(2, '0')}
                            >
                                {String(hour).padStart(2, '0')}
                            </option>
                        ))}
                    </select>

                    <span>:</span>

                    <select
                        value={timeParts.minute}
                        onChange={e => handleTimeChange('minute', e.target.value)}
                    >
                        {Array.from({ length: 60 }, (_, i) => i).map(minute => (
                            <option
                                key={minute}
                                value={String(minute).padStart(2, '0')}
                            >
                                {String(minute).padStart(2, '0')}
                            </option>
                        ))}
                    </select>

                    <select
                        value={timeParts.period}
                        onChange={e => handleTimeChange('period', e.target.value)}
                    >
                        <option value="AM">AM</option>
                        <option value="PM">PM</option>
                    </select>
                </div>
            </div>

            {/* Ticket types */}
            <div className="edit-ticket-types-section">

                <div className="edit-ticket-types-header">
                    <h3>Ticket Types</h3>

                    <button
                        type="button"
                        className="edit-add-ticket-btn"
                        onClick={addTicket}
                    >
                        + Add Ticket
                    </button>
                </div>

                {ticketTypes.map((ticket, index) => (
                    <div className="edit-ticket-type-row" key={ticket._id || index}>

                        <input
                            type="text"
                            placeholder="Ticket Name"
                            value={ticket.name}
                            onChange={e =>
                                updateTicket(index, 'name', e.target.value)
                            }
                            required
                        />

                        <input
                            type="number"
                            placeholder="Price"
                            min="0"
                            value={ticket.price}
                            onChange={e =>
                                updateTicket(index, 'price', e.target.value)
                            }
                            required
                        />

                        <input
                            type="number"
                            placeholder="Total Seats"
                            min={ticket.bookedSeats || 1}
                            value={ticket.totalSeats}
                            onChange={e =>
                                updateTicket(index, 'totalSeats', e.target.value)
                            }
                            required
                        />

                        <button
                            type="button"
                            className="edit-remove-ticket-btn"
                            onClick={() => removeTicket(index)}
                        >
                            Remove
                        </button>

                    </div>
                ))}

            </div>

            {/* Event location */}
            <div className="edit-location-section">

                <h3>Event Location</h3>

                <div className="edit-location-fields">

                    <input
                        type="text"
                        name="venue"
                        placeholder="Venue"
                        value={event.location.venue}
                        onChange={handleLocationChange}
                        required
                    />

                    <input
                        type="text"
                        name="address"
                        placeholder="Address"
                        value={event.location.address}
                        onChange={handleLocationChange}
                        required
                    />

                    <input
                        type="text"
                        name="city"
                        placeholder="City"
                        value={event.location.city}
                        onChange={handleLocationChange}
                        required
                    />

                </div>

                {/* Map preview */}
                {event.location.venue && event.location.city && (
                    <iframe
                        className="edit-location-map"
                        title="Event location"
                        src={`https://www.google.com/maps?q=${mapQuery}&output=embed`}
                        loading="lazy"
                    />
                )}

            </div>

            <button type="submit" hidden disabled={isSaving}>
                Save Changes
            </button>
        </form>
    );
}


export default function EditEvent() {
    const navigate = useNavigate();
    const params = useParams();

    // Supports either /edit-event/:id or /edit-event/:eventId.
    const eventId = params.eventId || params.id;

    const [event, setEvent] = useState({
        title: '',
        category: '',
        description: '',
        date: '',
        time: '',
        location: {
            venue: '',
            address: '',
            city: ''
        },
        image: ''
    });

    const [ticketTypes, setTicketTypes] = useState([]);
    const [imagePreview, setImagePreview] = useState('');
    const [selectedImage, setSelectedImage] = useState(null);

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showDeleteWarning, setShowDeleteWarning] = useState(false);
    const [pageError, setPageError] = useState('');

    // Getting the old values of the event from the backend
    useEffect(() => {
        async function getEvent(){
            try{
                const response = await fetch(`${API_URL}/${eventId}`);
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || 'Failed to load event.');
                }

                // Get the event from the backend response.
                const fetchedEvent = data.event;

                if (!fetchedEvent) {
                    throw new Error('Event data was not found.');
                }   

                setEvent({
                    ...fetchedEvent,
                    date: convertDate(fetchedEvent.date),
                    location: {
                        venue: fetchedEvent.location?.venue || '',
                        address: fetchedEvent.location?.address || '',
                        city: fetchedEvent.location?.city || ''
                    }
                });

                setTicketTypes(
                    (fetchedEvent.tickets || []).map(ticket => ({
                        ...ticket,
                        price: ticket.price ?? '',
                        totalSeats: ticket.totalSeats ?? '',
                        bookedSeats: ticket.bookedSeats || 0
                    }))
                );
                setImagePreview(fetchedEvent.image || '');
            } catch(err){
                setPageError(err.message);
            } finally {
                setIsLoading(false);
            }
        }

        if (eventId) {
            getEvent();
        } else {
            setPageError('Event ID is missing.');
            setIsLoading(false);
        }
    }, [eventId]);


    // Discard Changes and return to the dashboard
    function handleDiscard() {
        navigate('/home');
    }


    // Save the editted event
    async function handleSave(e, setFormError){
        setIsSaving(true);

        try{
            const token = localStorage.getItem('token');

            let image = event.image || '';

            // Only replace the old image if a new one was selected.
            if (selectedImage) {
                image = await readImage(selectedImage);
            }

            const data = {
                title: event.title,
                category: event.category,
                description: event.description,
                date: event.date,
                time: event.time,
                location: event.location,
                image,

                tickets: ticketTypes.map(ticket => {
                    const bookedSeats = Number(ticket.bookedSeats || 0);
                    const totalSeats = Number(ticket.totalSeats);

                    return {
                        _id: ticket._id,
                        name: ticket.name,
                        price: Number(ticket.price),
                        totalSeats,
                        bookedSeats,
                        availableSeats: totalSeats - bookedSeats
                    };
                })
            };

            const response = await fetch(`${API_URL}/${eventId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem('token');
                navigate('/login');
                return;
            }

            if (!response.ok) {
                throw new Error(result.error || 'Failed to update event.');
            }

            navigate('/home');
            
        } catch(err){
            setFormError(err.message);
        } finally {
            setIsSaving(false);
        }
    }


    // Delete only the event after the organizer confirms.
    async function handleDelete() {
        setIsDeleting(true);

        try {
            const token = localStorage.getItem('token');

            const response = await fetch(`${API_URL}/${eventId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const result = await response.json();

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem('token');
                navigate('/login');
                return;
            }

            if (!response.ok) {
                throw new Error(result.error || 'Failed to delete event.');
            }

            navigate('/home');

        } catch (error) {
            setPageError(error.message);
            setShowDeleteWarning(false);
        } finally {
            setIsDeleting(false);
        }
    }


    return (

        <>
        <Navbar />

        <main className="edit-event-panel">
            <Toolbar onDiscard={handleDiscard} onDelete={() => setShowDeleteWarning(true)} isSaving={isSaving} isDeleting={isDeleting}/>
            
            {isLoading ? (
                    <p className="edit-loading">Loading event...</p>
                ) : pageError ? (
                    <p className="edit-form-error">{pageError}</p>
                ) : (
                    <FormStructure
                        event={event}
                        setEvent={setEvent}
                        ticketTypes={ticketTypes}
                        setTicketTypes={setTicketTypes}
                        imagePreview={imagePreview}
                        setImagePreview={setImagePreview}
                        selectedImage={selectedImage}
                        setSelectedImage={setSelectedImage}
                        onSubmit={handleSave}
                        isSaving={isSaving}
                    />
                )}
        </main>   
        
        {/* Delete confirmation warning */}
            {showDeleteWarning && (
                <div className="edit-delete-overlay">
                    <div className="edit-delete-modal">

                        <h2>Delete Event?</h2>

                        <p>
                            Are you sure you want to delete this event?
                            This action cannot be undone.
                        </p>

                        <div className="edit-delete-actions">

                            <button
                                type="button"
                                className="edit-cancel-delete-btn"
                                onClick={() => setShowDeleteWarning(false)}
                                disabled={isDeleting || isSaving}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="edit-confirm-delete-btn"
                                onClick={handleDelete}
                                disabled={isDeleting || isSaving}
                            >
                                {isDeleting ? 'Deleting...' : 'Delete Event'}
                            </button>

                        </div>

                    </div>
                </div>
            )}

            </>
    );
}

