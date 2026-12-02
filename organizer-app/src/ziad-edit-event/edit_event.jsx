import './edit_event.css';
import '../shared/global.css'
import { Link, useNavigate, useParams } from 'react-router';
import backicon from '../../../shared/imgs/back.png'
import plusimg from '.././assets/plus.png'
import events from '../../../data_models/data/events.json';

const categories = ['Concert', 'Conference', 'Sports', 'Theater', 'Exhibition', 'Festival'];

function handle_submission(e, event, navigate){
    e.preventDefault();

    const data = new FormData(e.currentTarget);
    const title = String(data.get('name')).trim();

    if (!title) {
        window.alert('Name is required.');
        return;
    }

    const image = data.get('image');
    const availableTickets = Number(data.get('availabletickets'));
    const soldTickets = Math.max(0, event.totalTickets - event.availableTickets);

    const updatedEvent = {
        ...event,
        title,
        category: data.get('category'),
        description: String(data.get('description')).trim(),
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
    navigate('/');
}

function Toolbar({formId, onDiscard, onDelete}) {
    return (
    <div className="toolbar">
        <div className='backsection'>
            <Link to = "/" className='backbutton'>  <img src={backicon} className='backicon'/>   </Link>
            <h1>Edit Event</h1>
        </div>
        <div style={{display: 'flex', gap: '12px'}}>
            <button type='button' className='savebtn discardbtn' onClick={onDiscard}>Discard</button>
            <button type='button' className='savebtn deletebtn' onClick={onDelete}>Delete</button>
            <button type='submit' form={formId} className='savebtn'>Save</button>
        </div>
    </div>
    );
}

function Seating_panel(){
    return(
        <>
        </>
    );
}

function Location_panel() {
    return(
        <>
        </>
    );
}

function Form_structure({event, onSubmit, Location, Seating}) {
    return(
        <>

        <form className="add-event-form" id = "addeventform" onSubmit={onSubmit}>
            <div className = "img-input-area">
                <label htmlFor=''>
                    <h3>Image</h3>
                    <input type = 'file' name = 'image'/>
                </label>
            </div>
            <div className = 'input-row'>
                <label>
                    <h3>Name</h3>
                    <input type = 'text' name = 'name' placeholder='Name' defaultValue={event.title} required/>
                </label>
                <label>
                    <h3>Category</h3>
                    <select  name = 'category' placeholder='category' defaultValue={event.category} required>
                        {categories.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </label>
            </div>
            <div className = 'input-row'>
                <label>
                    <h3>Description</h3>
                    <textarea name = 'description' placeholder='Description' defaultValue={event.description} required/>
                </label>
                <div id = 'dateprice'>
                    <h3>Date & Time</h3>
                    <div className = 'date-row'>
                        <div className='timepill'>
                        <h5>DAY</h5>
                        </div>
                        <div className='timepill'>
                        <h5>DAY</h5>
                        </div>
                        <div className='timepill'>
                        <h5>DAY</h5>
                        </div>
                    </div>
                    <div className = 'date-row'>
                        <div className='timepill'>
                        <h5>DAY</h5>
                        </div>
                        <div className='timepill'>
                        <h5>DAY</h5>
                        </div>
                    </div>
                    <label>
                        <h3>Ticket price</h3>
                        <input type="text" inputMode="numeric" pattern="[0-9]*" name = 'ticketprice' placeholder='Price / Ticket' defaultValue={event.price} required/>
                    </label>
                    <label>
                        <h3>Available Tickets</h3>
                        <input type="text" inputMode="numeric" pattern="[0-9]*" name = 'availabletickets' placeholder='Number of Available Tickets' defaultValue={event.availableTickets} required/>
                    </label>
                </div>
            </div>
        </form>
        </>
    );
}

export default function EditEvent() {
    const { eventId } = useParams();
    const navigate = useNavigate();
    const event = events.find((item) => item._id === eventId);

    if (!event) {
        return (
        <div className='page-wrapper'>
            <main className="add-event-panel">
                <h1>Event not found</h1>
            </main>
        </div>);
    }

    return (
    <div className='page-wrapper'>
        <main className="add-event-panel">
            <Toolbar formId={'addeventform'} onDiscard={() => navigate('/')} onDelete={() => handle_delete(event, navigate)}/>
            <img src={plusimg} id='plusimg'/>
            <Form_structure 
            key={event._id}
            event={event}
            onSubmit={(e) => handle_submission(e, event, navigate)}
            Location = {Location_panel}
            Seating = {Seating_panel}
            />
        </main>
    </div>);
}