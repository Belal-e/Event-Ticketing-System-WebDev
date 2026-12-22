import './UserTicket.css'
import Navbar from '../shared/Components';
import '../shared/global.css'
import { useNavigate } from 'react-router';
import { Load_Tickets, Rating, Generate_QR, Post_Comment, Report_Organizer, Scan_Ticket_QR } from './Api_Ticket_Call'; //Report_Organizer & Scan_Ticket_QR added (Philo)
import { useState, useEffect } from 'react';


//assets
import RatedStar from './assets/Rated Star.svg';
import EmptyStar from './assets/Empty Star.svg';
import Ticket_icon from './assets/Ticket_icon.png';
import back_btn from '../assets/back arrow.png';

//barcode version
function Upcoming_Event_card_details({ upcoming_event, onReportOrganizer, onTicketCheckedIn }) {
    const [time, settime] = useState(0);
    const [Details, SetDetails] = useState(true);
    const [isScanning, setIsScanning] = useState(false); //Philo
    const [scanError, setScanError] = useState(""); //Philo


    useEffect(() => {
        const updateTime = () => {
            let event_date = new Date(upcoming_event.date);

            const rawTime = String(upcoming_event.start_time || upcoming_event.time || "00:00");
            const [h = "0", m = "0", s = "0"] = rawTime.split(":");

            event_date.setHours(Number(h) || 0, Number(m) || 0, Number(s) || 0);

            settime(event_date.getTime() - Date.now());
            if (event_date.getTime() - Date.now() < 0) {
                //event finished
                // Event_Update(upcoming_event.event_title);
            }
        };
        updateTime();
        const interval = setInterval(updateTime, 60000);
        return () => clearInterval(interval);
    }, [upcoming_event.date, upcoming_event.start_time, upcoming_event.time]);
    const days = Math.floor(time / 86400000);
    const hours = Math.floor((time / 3600000) % 24);
    const minutes = Math.floor((time / 60000) % 60);


    //one-time QR code (Philo)
    const isCheckedIn = upcoming_event.check_in_status === "Checked In" || Boolean(upcoming_event.qr_used);
    const scanUrl = upcoming_event.qr_token
        ? `${window.location.origin}/api/UserTicket/scan/${upcoming_event.qr_token}`
        : "";
    const qr_code = !isCheckedIn && scanUrl ? Generate_QR(scanUrl) : "";

    async function handleScanQr(e) {
        e.stopPropagation();
        if (!upcoming_event.qr_token || isCheckedIn) return;
        setIsScanning(true);
        setScanError("");
        const result = await Scan_Ticket_QR(upcoming_event.qr_token);
        setIsScanning(false);
        if (!result.ok) {
            setScanError(result.error || "Could not check in ticket.");
            if (result.status === 409) {
                onTicketCheckedIn?.(upcoming_event.booking_id, result.checkInTime);
            }
            return;
        }
        onTicketCheckedIn?.(upcoming_event.booking_id, result.data?.checkInTime || "");
    }

    return (
        !Details ? <Upcoming_event_card upcoming_event={upcoming_event} onReportOrganizer={onReportOrganizer} onTicketCheckedIn={onTicketCheckedIn} />
            :
            <div className='event_card' id="upcoming_event_card" onClick={() => {
                SetDetails(false)
            }}>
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
                    {upcoming_event.ticket_code && (
                        <p className="ticket-code-label">Code: {upcoming_event.ticket_code}</p>
                    )}
                    {/* Report organizer button (Philo) */}
                    <button
                        type="button"
                        className="report-org-btn"
                        onClick={(e) => {
                            e.stopPropagation();
                            onReportOrganizer?.(upcoming_event);
                        }}
                    >
                        Report Organizer
                    </button>
                    <div id="Days_left">
                        {/* One-time QR check-in block (Philo) */}
                        {isCheckedIn ? (
                            <div className="qr-used-box">
                                <span className="qr-checked-in-badge">✓ Checked In</span>
                                <small>
                                    {upcoming_event.check_in_time
                                        ? `Used at ${upcoming_event.check_in_time}`
                                        : "One-time QR already used"}
                                </small>
                            </div>
                        ) : (
                            <div className="qr-panel" onClick={(e) => e.stopPropagation()}>
                                {qr_code && <img id="qr" src={qr_code} alt="One-time ticket QR code" />}
                                <small className="qr-note">Single-use QR • Scans once to check in</small>
                                <button
                                    type="button"
                                    className="qr-scan-btn"
                                    disabled={isScanning || !upcoming_event.qr_token}
                                    onClick={handleScanQr}
                                >
                                    {isScanning ? "Checking in..." : "Scan / Check In"}
                                </button>
                                {scanError && <small className="qr-scan-error">{scanError}</small>}
                            </div>
                        )}
                        <div id="Days_left_frame">
                            {
                                (() => {
                                    if (days > 0) {
                                        return days > 1 ? <h2>in {days} days</h2> : <h2>in {days} day</h2>
                                    }
                                    else {
                                        return <h2>{hours} : {minutes}</h2>
                                    }
                                })()
                            }
                        </div>
                    </div>
                </div>
            </div>
    )
}

//Creates card for an upcoming event
function Upcoming_event_card({ upcoming_event, onReportOrganizer, onTicketCheckedIn }) {
    const [time, settime] = useState(0);
    const [Details, SetDetails] = useState(false);
    useEffect(() => {
        const updateTime = () => {
            let event_date = new Date(upcoming_event.date);

            const rawTime = String(upcoming_event.start_time || upcoming_event.time || "00:00");
            const [h = "0", m = "0", s = "0"] = rawTime.split(":");

            event_date.setHours(Number(h) || 0, Number(m) || 0, Number(s) || 0);

            settime(event_date.getTime() - Date.now());
            if (event_date.getTime() - Date.now() < 0) {
                //event finished
                // Event_Update(upcoming_event.event_title);
            }
        };
        updateTime();
        const interval = setInterval(updateTime, 60000);
        return () => clearInterval(interval);
    }, [upcoming_event.date, upcoming_event.start_time, upcoming_event.time]);

    const days = Math.floor(time / 86400000);
    const hours = Math.floor((time / 3600000) % 24);
    const minutes = Math.floor((time / 60000) % 60);
    const isCheckedIn = upcoming_event.check_in_status === "Checked In" || Boolean(upcoming_event.qr_used);
    return (
        Details ? <Upcoming_Event_card_details upcoming_event={upcoming_event} onReportOrganizer={onReportOrganizer} onTicketCheckedIn={onTicketCheckedIn} />
            :
            <div className='event_card' id="upcoming_event_card" onClick={
                () => {
                    //show barcode and resize
                    console.log("Details");
                    SetDetails(true);
                }}>
                <img src={upcoming_event.poster_img} alt='Event Image'></img>
                {/*Event Details*/}
                <div id="Event_details">
                    <h1>{upcoming_event.event_title}</h1>
                    <div id="seat_details">
                        {upcoming_event.no_seats > 1 ? <h3>{upcoming_event.no_seats} seats</h3> : <h3>{upcoming_event.no_seats} seat</h3>}
                        <h3>|</h3>
                        <h3>{upcoming_event.seat_type}</h3>
                    </div>
                    <h3>{upcoming_event.category}</h3>
                    {isCheckedIn && (
                        <span className="qr-checked-in-badge">
                            ✓ Checked In{upcoming_event.check_in_time ? ` • ${upcoming_event.check_in_time}` : ""}
                        </span>
                    )}
                    {/* Report organizer button (Philo) */}
                    <button
                        type="button"
                        className="report-org-btn"
                        onClick={(e) => {
                            e.stopPropagation();
                            onReportOrganizer?.(upcoming_event);
                        }}
                    >
                        Report Organizer
                    </button>
                    <div id="Days_left">
                        <div id="Days_left_frame">
                            {
                                (() => {

                                    if (days > 0) {
                                        return days > 1 ? <h2>in {days} days</h2> : <h2>in {days} day</h2>
                                    }
                                    else {
                                        return <h2>{hours} : {minutes}</h2>
                                    }
                                })()
                            }
                        </div>
                    </div>
                </div>
            </div>
    )
}



//Creates card for a finished event
function Finished_event_card_details({ finished_event }) {
    const [rating, SetRating] = useState(finished_event.rating)
    const [details, SetDetails] = useState(true);
    return (
        !details ?
            <Finished_event_card finished_event={finished_event} />
            :
            <>
                <div className='event_card' id="Finished_event_card" onClick={
                    () => {
                        SetDetails(false);
                    }
                }>
                    {console.log(finished_event.poster_img)}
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
                                    if (star <= rating) {
                                        return <img className='rating_star' src={RatedStar} onClick={async () => {
                                            SetRating(star)
                                            await Rating(finished_event.event_title, star);
                                        }
                                        }></img>
                                    }
                                    else {
                                        return <img className='rating_star' src={EmptyStar} onClick={async () => {
                                            SetRating(star)
                                            await Rating(finished_event.event_title, star);
                                        }
                                        }></img>
                                    }
                                })
                            }
                        </div>
                    </div>
                </div>
            </>
    )
}

//Creates card for a finished event
function Finished_event_card({ finished_event, onReportOrganizer }) {
    const [rating, SetRating] = useState(finished_event.rating)
    const [detail, SetDetails] = useState(false);
    const [comment,SetComment] = useState(finished_event.comment);
    return (
        detail ?
            <Finished_event_card_details finished_event={finished_event} />
            :
            <>
                <div className='event_card' id="Finished_event_card" onClick={
                    () => {
                        SetDetails(true)
                    }
                }>
                    {console.log(finished_event.poster_img)}
                    <img src={"/fake_Assets/TheWeekend_img.png"}></img>
                    {/*Event Details*/}
                    <div id="Event_details"

                        onClick={(e) => {
                            e.stopPropagation();
                        }}

                    >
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
                                    if (star <= rating) {
                                        return <img className='rating_star' src={RatedStar} onClick={async () => {
                                            SetRating(star)
                                            await Rating(finished_event.event_title, star);
                                        }
                                        }></img>
                                    }
                                    else {
                                        return <img className='rating_star' src={EmptyStar} onClick={async () => {
                                            SetRating(star)
                                            await Rating(finished_event.event_title, star);
                                        }
                                        }></img>
                                    }
                                })
                            }
                        </div>
                        <div id="comment_div">
                            <textarea id='Comment' value={comment} onChange={(e) => {
                                SetComment(e.target.value);
                            }}/>

                            <button id='comment_btn' onClick={
                                async () => {
                                    console.log("Pressed comment button")
                                    await Post_Comment(comment, finished_event.event_title)
                                }
                            }>Post Comment</button>
                            {/* Report organizer button (Philo) */}
                            <button
                                type="button"
                                className="report-org-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onReportOrganizer?.(finished_event);
                                }}
                            >
                                Report Organizer
                            </button>
                        </div>

                    </div>
                </div>
            </>
    )
}

//Create Category Filters
function CategoryFilter({ Events, SetState }) {
    let Category = ["All"]
    Events.map(event => {
        let found = false;
        if (!Category.includes(event.category)) {
            Category.push(event.category);
        }
    })
    console.log(Category);

    return (
        <div className="filter_div">
            <select className="filter" onChange={e => SetState(e.target.value)} options>
                {
                    Category.map(
                        category => {
                            return <option value={category}>{category}</option>
                        }
                    )
                }
            </select>
        </div>
    )

}


/*
    Main function that will be called for My Ticket Page

    parameter:
    identification for user

*/
export default function UserTicket() {
    const [Tickets, setTickets] = useState([]);
    const [category_filter_upcoming, set_Category_Filter_upcoming] = useState("All")
    const [days_filter_upcoming, set_days_Filter] = useState("Days")
    const [category_filter_previous, set_Category_Filter_previous] = useState("All")
    //Report organizer state (Philo)
    const [reportTarget, setReportTarget] = useState(null);
    const [reportReason, setReportReason] = useState("Event Misrepresentation");
    const [reportDetails, setReportDetails] = useState("");
    const [reportError, setReportError] = useState("");
    const [reportSuccess, setReportSuccess] = useState("");
    const [isReporting, setIsReporting] = useState(false);
    const navigation = useNavigate()

    //Report organizer handler (Philo)
    const ORGANIZER_REPORT_REASONS = [
        "Event Misrepresentation",
        "Event Cancelled Without Refund",
        "Poor Organization / Safety Issue",
        "Harassment / Unprofessional Conduct",
        "Scam / Fraud Suspicion",
        "Other"
    ];

    function handleTicketCheckedIn(bookingId, checkInTime) {
        setTickets((prev) =>
            prev.map((t) =>
                String(t.booking_id) === String(bookingId)
                    ? { ...t, qr_used: true, check_in_status: "Checked In", check_in_time: checkInTime }
                    : t
            )
        );
        setReportSuccess("Ticket checked in! One-time QR code is now used.");
        setTimeout(() => setReportSuccess(""), 3500);
    }

    function openReportModal(ticket) {
        setReportTarget(ticket);
        setReportReason(ORGANIZER_REPORT_REASONS[0]);
        setReportDetails("");
        setReportError("");
    }

    async function handleSubmitOrganizerReport(e) {
        e.preventDefault();
        if (!reportTarget) return;
        setIsReporting(true);
        setReportError("");

        const result = await Report_Organizer(
            String(reportTarget.event_id),
            reportReason,
            reportDetails.trim()
        );
        setIsReporting(false);

        if (!result.ok) {
            setReportError(result.error || "Failed to submit report.");
            return;
        }

        const title = reportTarget.event_title;
        setReportTarget(null);
        setReportSuccess(`Report submitted for "${title}".`);
        setTimeout(() => setReportSuccess(""), 3500);
    }

    //Get User Ticket from database using an api
    //Tickets = await fetch(URL).json()
    //split tickets to upcoming and done will be implemented when database and api's are set up

    useEffect(() => {
        const loadtickets = async () => {
            try {
                const data = await Load_Tickets();
                setTickets(data);
            }
            catch (e) {
                console.error("Failed to Load Tickets", e);
                if (e.message === "Authentication required." ||
                    e.message === "Expired token." ||
                    e.message === "Invalid token.") {
                    localStorage.removeItem("token");
                    navigation("/login");
                }
            }
        }
        loadtickets()
    }, [])


    const upcoming_events = [];
    const previous_events = [];
    try {
        for (let ticket of Tickets) {
            if (ticket["event_status"] == "Upcoming") {
                //get days till event
                upcoming_events.push(ticket);
            }
            else {
                previous_events.push(ticket);
            }
        }
    }
    catch (exception) {
        //User probably doesn't have tickets
        console.log(exception);
    }

    console.log(upcoming_events)
    console.log(previous_events)
    return (


        <>
            {/*Fixed header with Website logo and options*/}
            <Navbar
                userAvatar={"https://placehold.co/60x60/111111/FFFFFF?text=LH"}
            />

            <div id="body"> {/*this div is temp*/}

                {/*page name*/}
                <div id="page_name">

                    {/*Go back button*/}
                    <button style={{ cursor: 'pointer' }}
                        onClick={
                            () => {
                                navigation("/attendee-homepage")
                            }
                        }>
                        <img src={back_btn}></img>
                    </button>

                    <h1 className='title'>Your Tickets</h1>
                </div>

                <h2 id="Upcoming_Events">Upcoming Events</h2>

                {/* Report confirmation message (Philo) */}
                {reportSuccess && (
                    <p className="report-org-success" role="status">{reportSuccess}</p>
                )}


                {/*Filter for upcoming events*/}

                <CategoryFilter Events={upcoming_events} SetState={set_Category_Filter_upcoming} />

                {/*Upcoming Event cards*/}

                {
                    upcoming_events.map(event => {
                        if ((category_filter_upcoming == event.category || category_filter_upcoming == "All"))
                            return <Upcoming_event_card key={event.booking_id || event.event_id} upcoming_event={event} onReportOrganizer={openReportModal} onTicketCheckedIn={handleTicketCheckedIn} />
                    })
                }



                <div className='splitter'>
                    <img src={Ticket_icon}></img>
                    <h1>------------------------------------------------</h1> {/*connector might change in future*/}
                    <img src={Ticket_icon}></img>
                </div>
                <h2>Previous Events</h2>

                {/*Filter for finished events*/}
                <CategoryFilter Events={previous_events} SetState={set_Category_Filter_previous}></CategoryFilter>

                {
                    previous_events.map(event => {
                        if ((category_filter_previous == event.category || category_filter_previous == "All")) {
                            return <Finished_event_card key={event.event_id} finished_event={event} onReportOrganizer={openReportModal} />
                        }
                    })
                }
            </div>

            {/* Report Organizer modal (Philo) */}
            {reportTarget && (
                <div
                    className="report-org-backdrop"
                    role="dialog"
                    aria-modal="true"
                    onClick={() => !isReporting && setReportTarget(null)}
                >
                    <form
                        className="report-org-modal"
                        onSubmit={handleSubmitOrganizerReport}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h2>Report Organizer</h2>
                        <p className="report-org-sub">
                            Event: <strong>{reportTarget.event_title}</strong>
                        </p>
                        <label className="report-org-field">
                            <span>Reason</span>
                            <select
                                value={reportReason}
                                onChange={(e) => setReportReason(e.target.value)}
                                required
                            >
                                {ORGANIZER_REPORT_REASONS.map((reason) => (
                                    <option key={reason} value={reason}>
                                        {reason}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="report-org-field">
                            <span>Additional Details (optional)</span>
                            <textarea
                                rows={3}
                                placeholder="Describe the issue..."
                                value={reportDetails}
                                onChange={(e) => setReportDetails(e.target.value)}
                            />
                        </label>
                        {reportError && (
                            <p className="report-org-error" role="alert">{reportError}</p>
                        )}
                        <div className="report-org-actions">
                            <button
                                type="button"
                                className="report-org-cancel"
                                disabled={isReporting}
                                onClick={() => setReportTarget(null)}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="report-org-submit"
                                disabled={isReporting}
                            >
                                {isReporting ? "Submitting..." : "Submit Report"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    )
}