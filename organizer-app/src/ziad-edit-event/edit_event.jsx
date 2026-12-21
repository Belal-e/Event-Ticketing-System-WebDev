import './edit_event.css';
import '../shared/global.css';
import { Link, useNavigate, useParams } from 'react-router';
import backicon from '../../../shared/imgs/back.png';
import plusimg from '.././assets/plus.png';
import events from '../../../data_models/data/events.json';

const categories = ['Concert', 'Conference', 'Sports', 'Theater', 'Exhibition', 'Festival'];

function getTimeParts(time) {
    const [hours, minutes] = (time || '20:00').split(':');
    const h = Number(hours);

    return {
        hour: String(h % 12 || 12).padStart(2, '0'),
        minute: minutes,
        period: h >= 12 ? 'PM' : 'AM'
    };
}

function handle_submission(e, event, navigate) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const title = String(data.get('name')).trim();

    if (!title) return window.alert('Name is required.');

    let hour = Number(data.get('hour'));
    const period = data.get('period');

    if (period === 'PM' && hour !== 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;

    const image = data.get('image');
    const availableTickets = Number(data.get('availabletickets'));
    const soldTickets = Math.max(0, event.totalTickets - event.availableTickets);

    const updatedEvent = {
        ...event,
        title,
        category: data.get('category'),
        description: String(data.get('description')).trim(),
        date: data.get('date'),
        time: `${String(hour).padStart(2, '0')}:${data.get('minute')}`,
        price: Number(data.get('ticketprice')),
        availableTickets,
        totalTickets: soldTickets + availableTickets,
        image: image && image.size > 0 ? `/images/${image.name}` : event.image
    };

    console.log('Updated event:', updatedEvent);
    navigate('/');
}

function handle_delete(event, navigate) {
    if (!window.confirm(`Delete "${event.title}"? This can't be undone.`)) return;
    console.log('Deleted event:', event._id);
    navigate('/home');
}

function Toolbar({ formId, onDiscard, onDelete }) {
    return (
        <div className="toolbar">
            <div className="backsection">
                <Link to="/" className="backbutton">
                    <img src={backicon} className="backicon" alt="Back" />
                </Link>
                <h1>Edit Event</h1>
            </div>

            <div className="toolbar-actions">
                <button type="button" className="savebtn discardbtn" onClick={onDiscard}>Discard</button>
                <button type="button" className="savebtn deletebtn" onClick={onDelete}>Delete</button>
                <button type="submit" form={formId} className="savebtn">Save</button>
            </div>
        </div>
    );
}

function Form_structure({ event, onSubmit }) {
    const time = getTimeParts(event.time);

    return (
        <form className="add-event-form" id="addeventform" onSubmit={onSubmit}>
            <div className="img-input-area">
                <label>
                    <h3>Image</h3>
                    <input type="file" name="image" accept="image/*" />
                </label>
            </div>

            <div className="input-row">
                <label>
                    <h3>Name</h3>
                    <input name="name" placeholder="Name" defaultValue={event.title} required />
                </label>

                <label>
                    <h3>Category</h3>
                    <select name="category" defaultValue={event.category} required>
                        {categories.map(item => <option key={item}>{item}</option>)}
                    </select>
                </label>
            </div>

            <div className="input-row">
                <label>
                    <h3>Description</h3>
                    <textarea name="description" placeholder="Description" defaultValue={event.description} required />
                </label>

                <div id="dateprice">
                    <h3>Date & Time</h3>

                    <label>
                        <h3>Date</h3>
                        <input type="date" name="date" defaultValue={event.date} required />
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
                                defaultValue={time.hour}
                                aria-label="Hour"
                                required
                            />

                            <span className="time-colon">:</span>

                            <input
                                className="timepill"
                                type="number"
                                name="minute"
                                min="0"
                                max="59"
                                step="1"
                                defaultValue={time.minute}
                                aria-label="Minute"
                                required
                            />

                            <select className="timepill" name="period" defaultValue={time.period}>
                                <option>AM</option>
                                <option>PM</option>
                            </select>
                        </div>
                    </label>

                    <label>
                        <h3>Ticket price</h3>
                        <input type="number" name="ticketprice" placeholder="Price / Ticket" defaultValue={event.price} min="0" required />
                    </label>

                    <label>
                        <h3>Available Tickets</h3>
                        <input type="number" name="availabletickets" placeholder="Number of Available Tickets" defaultValue={event.availableTickets} min="0" required />
                    </label>
                </div>
            </div>
        </form>
    );
}

export default function EditEvent() {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const event = events.find(item => item._id === eventId);

    if (!event) {
        return <main className="add-event-panel"><h1>Event not found</h1></main>;
    }

    return (
        <div className="page-wrapper">
            <main className="add-event-panel">
                <Toolbar
                    formId="addeventform"
                    onDiscard={() => navigate('/')}
                    onDelete={() => handle_delete(event, navigate)}
                />

                <img src={plusimg} id="plusimg" alt="" />

                <Form_structure
                    key={event._id}
                    event={event}
                    onSubmit={e => handle_submission(e, event, navigate)}
                />
            </main>
        </div>
    );
}

