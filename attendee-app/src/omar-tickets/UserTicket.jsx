import './UserTicket.css'
import Navbar from '../shared/Components';
import '../shared/global.css'
import { useNavigate } from 'react-router';


//test data
import FootballImg from './fake_Assets/Football_img.jpg';
import f1img from './fake_Assets/F1_img.png';
import concertimg from './fake_Assets/TheWeekend_img.png';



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
                                return <img className='rating_star' src={RatedStar} onClick={()=>SetRating(star)}></img>
                            }
                            else{
                                return <img className='rating_star' src={EmptyStar} onClick={()=>SetRating(star)}></img>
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
        
        const upcoming_events = 
        [
            {
                poster_img: FootballImg,
                event_title: 'Al Ahly v Zamalek FC',
                no_seats: 3,
                seat_type: 'Category A',
                category:'Sport',
                days_left: '5 days'
            },
            {
                poster_img: f1img,
                event_title: 'Abu Dhabi Grand Prix',
                no_seats: 5,
                seat_type: 'Grandstand',
                category:'Racing',
                days_left: '2 days'
            }

        ]

        const previous_events = 
        [
            {
                poster_img: FootballImg,
                event_title: 'Al Ahly v Zamalek FC',
                no_seats: 3,
                seat_type: 'Category A',
                category:'Sport',
                rating:3
            },
            {
                poster_img: concertimg,
                event_title: 'The Weeknd',
                no_seats: 1,
                seat_type: 'Front Seats',
                category:'Concert',
                rating:4
            }

        ]

        //filter usestate
        const [category_filter_upcoming,set_Category_Filter_upcoming] = useState("All")
        const [days_filter_upcoming,set_days_Filter] = useState("Days")
        const [category_filter_previous,set_Category_Filter_previous] = useState("All")
        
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

                    {/*Go back button*/}
                    <button style={{cursor: 'pointer'}}
                    onClick={
                        ()=>{
                            navigation("/attendee-homepage")
                        }
                    }>
                        <img src={back_btn}></img>
                    </button>

                    <h1 className='title'>Your Tickets</h1>
                </div>

                <h2 id="Upcoming_Events">Upcoming Events</h2>


                {/*Filter for upcoming events*/}
                <div className="filter_div">
                    <select className="filter" onChange={e => set_Category_Filter_upcoming(e.target.value)}>
                        <option value="All">All</option>
                        <option value="Sport">Sport</option>
                        <option value="Racing">Racing</option>
                    </select>
                    
                    {/* <select className="filter">
                        <select className="filter" onChange={e => set_days_Filter(e.target.value)}>
                        <option value="Days">Days</option>
                        <option value="5">5 Days</option>
                        <option value="3">3 Days</option>
                    </select>
                    </select> */}

                </div>

                {/*Upcoming Event cards*/}
                
                {
                    upcoming_events.map(event=>{
                    if((category_filter_upcoming == event.category || category_filter_upcoming == "All"))
                        return <Upcoming_event_card upcoming_event={event} />
                    })
                }
                
                

                <div className='splitter'>
                    <img src={Ticket_icon}></img>
                    <h1>------------------------------------------------</h1> {/*connector might change in future*/}
                    <img src={Ticket_icon}></img>
                </div>
                <h2>Previous Events</h2>
                
                {/*Filter for finished events*/}
                <div className="filter_div">
                    <select className="filter" onChange={e => set_Category_Filter_previous(e.target.value)}>
                        <option value="All">All</option>
                        <option value="Sport">Sport</option>
                        <option value="Racing">Racing</option>
                    </select>
                </div>

                {
                    previous_events.map(event =>{
                        if((category_filter_previous == event.category || category_filter_previous == "All")){
                            return <Finished_event_card finished_event={event} />
                        }
                    } )
                }
                
                
            
            </div>
        </>
    )
}