import './UserTicket.css'
import Navbar from '../shared/Components';
import '../shared/global.css'
import { useNavigate } from 'react-router';
//test data
import FootballImg from './fake_Assets/Football_img.jpg';
import f1img from './fake_Assets/F1_img.png';



//assets
import RatedStar from './assets/Rated Star.svg';
import EmptyStar from './assets/Empty Star.svg';
import Ticket_icon from './assets/Ticket_icon.png';
import back_btn from '../assets/back arrow.png';
import { useState } from 'react';



//Creates card for an upcoming event
function Upcoming_event_card({upcoming_event}){
    return(
        <div className='event_card' id="upcoming_event_card">
            <img src={upcoming_event.poster_img}></img>
            {/*Event Details*/}
            <div id="Event_details">
                <h1>{upcoming_event.event_title}</h1>
                <div id="seat_details">
                    {upcoming_event.no_seats > 1 ? <h3>{upcoming_event.no_seats} seats</h3> : <h3>{upcoming_event.no_seats} seat</h3>}
                    <h3>|</h3>
                    <h3>{upcoming_event.seat_type}</h3>
                </div>
                <h3>{upcoming_event.category}</h3>
                <div id="Days_left">
                    <div id="Days_left_frame">
                        <h2>in {upcoming_event.days_left}</h2>
                    </div>
                </div>
            </div>
        </div>
    )
}





//Creates card for a finished event
function Finished_event_card({finished_event}){
    const [rating,SetRating] = useState(finished_event.rating)
   
    return(
        <>
        <div className='event_card' id="Finished_event_card">
            <img src={finished_event.poster_img}></img>
            {/*Event Details*/}
            <div id="Event_details">
                <h1>{finished_event.event_title}</h1>
                <div id="seat_details">
                    {finished_event.no_seats > 1 ? <h3>{finished_event.no_seats} seats</h3> : <h3>{finished_event.no_seats} seat</h3>}
                    <h3>|</h3>
                    <h3>{finished_event.seat_type}</h3>
                </div>
                <h3>{finished_event.category}</h3>
                <div id="Star_Rating">
                    {
                        [1, 2, 3, 4, 5].map(star => {
                            if(star <= rating){
                                
                                return <img src={RatedStar} onClick={()=>SetRating(star)}></img>
                            }
                            else{
                                return <img src={EmptyStar} onClick={()=>SetRating(star)}></img>
                            }
                        })
                    }
                </div>
            </div>
        </div>
        </>
    )
}





/*
    Main function that will be called for My Ticket Page

    parameter:
    identification for user

*/
export default function UserTicket(
    userid
){
        //Get User Ticket from database using an api
        //Tickets = await fetch(URL).json()
        

        //split tickets to upcoming and done will be implemented when database and api's are set up


        
        const event_football = {
            poster_img: FootballImg,
            event_title: 'Al Ahly v Zamalek FC',
            no_seats: 3,
            seat_type: 'Category A',
            category:'Sports',
            days_left: '5 days'
        }

        const event_football_finished = {
            poster_img: f1img,
            event_title: 'Abu Dhabi Grand Prix',
            no_seats: 5,
            seat_type: 'Grandstand',
            category:'Racing',
            rating: 0
        }
        
        const navigation = useNavigate()
        
        return(
            
            
        <>
            {/*Fixed header with Website logo and options*/}
            <Navbar 
            userAvatar={"https://placehold.co/60x60/111111/FFFFFF?text=LH"} 
            
            />

            <div id="body"> {/*this div is temp*/}

                {/*page name*/}
                <div id="page_name">
                    <button
                    onClick={
                        ()=>{
                            
                            navigation("/attendee-homepage")
                        }
                    }
                    
                    
                    >
                        <img src={back_btn}></img>
                    </button>
                    <h1 className='title'>Your Tickets</h1>
                </div>

                <h2 id="Upcoming_Events">Upcoming Events</h2>


                {/*Filter for upcoming events*/}
                <div className="filter_div">
                    <select className="filter"></select>
                    <select className="filter"></select>
                </div>

                {/*Upcoming Event cards*/}
                
                <Upcoming_event_card upcoming_event={event_football} />
                

                <div className='splitter'>
                    <img src={Ticket_icon}></img>
                    <h1>------------------------------------------------</h1> {/*connector might change in future*/}
                    <img src={Ticket_icon}></img>
                </div>
                <h2>Previous Events</h2>
                
                {/*Filter for finished events*/}
                <div className="filter_div">
                    <select className="filter"></select>
                </div>



                <Finished_event_card finished_event={event_football_finished} />
                
                
            
            </div>
        </>
    )
}