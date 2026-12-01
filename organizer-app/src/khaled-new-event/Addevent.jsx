import './addevent.css';
import '../shared/global.css'
import { Link } from 'react-router';
import backicon from '../../../shared/imgs/back.png'
import plusimg from '.././assets/plus.png'

function handle_submission(){

}

function Toolbar({formId}) {
    return (
    <div className="toolbar">
        <div className='backsection'>
            <Link to = "/" className='backbutton'>  <img src={backicon} className='backicon'/>   </Link>
            <h1>Create New Event</h1>
        </div>
        <button type='submit' form={formId} className='savebtn'>Save</button>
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

function Form_structure({Location, Seating}) {
    return(
        <>

        <form className="add-event-form" id = "addeventform">
            <div className = "img-input-area">
                <label htmlFor=''>
                    <h3>Image</h3>
                    <input type = 'file'/>
                </label>
            </div>
            <div className = 'input-row'>
                <label>
                    <h3>Name</h3>
                    <input type = 'text' name = 'name' placeholder='Name' required/>
                </label>
                <label>
                    <h3>Category</h3>
                    <select  name = 'category' placeholder='category' defaultValue={"Select an option..."} required>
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
                        <input type="text" inputMode="numeric" pattern="[0-9]*" name = 'ticketprice' placeholder='Price / Ticket' required/>
                    </label>
                    <label>
                        <h3>Available Tickets</h3>
                        <input type="text" inputMode="numeric" pattern="[0-9]*" name = 'availabletickets' placeholder='Number of Available Tickets' required/>
                    </label>
                </div>
            </div>
        </form>
        </>
    );
}

export default function AddEvent() {
    return (
    <div className='page-wrapper'>
        <main className="add-event-panel">
            <Toolbar formId={'addeventform'}/>
            <img src={plusimg} id='plusimg'/>
            <Form_structure 
            Location = {Location_panel}
            Seating = {Seating_panel}
            />
        </main>
    </div>);
}