import express from 'express'
import crypto from 'crypto' //Philo
import os from 'os' //Philo
import { authenticateToken } from './auth.js'
const router = express.Router();
router.use(express.json());

import { Users, Events, Bookings, Reports } from './Database_Connection.js'; //Reports added (Philo)

//detect laptop LAN IP so mobile phones on the same Wi-Fi can scan QR codes (Philo)
function getBackendPublicUrl() {
    if (process.env.PUBLIC_BACKEND_URL) {
        return process.env.PUBLIC_BACKEND_URL.replace(/\/+$/, "");
    }
    const nets = os.networkInterfaces();
    for (const addrs of Object.values(nets)) {
        for (const addr of addrs || []) {
            if (addr.family === "IPv4" && !addr.internal) {
                return `http://${addr.address}:3000`;
            }
        }
    }
    return "http://localhost:3000";
}

//========================================================Api Calls for User_Tickets======================================================================

//Get all tickets user has booked

/*
    Get all tickets user has booked
    Return event: 
                Event Name,
                Event poster Image,
                Event Category, 
                Number of seats booked,
                Seat Category
                Event Date
                Event Start Time
                Event Status (Used to filter upcoming events from previous events)
                Rating (It is not shown if event is upcoming)
*/

// /UserTicket/
router.get("/", authenticateToken, async (req, res) => {
    try {
        const user_id = req.user.sub;
        const bookings = await Bookings.find({ _userid: user_id });

        let User_events = [];
        for (let booking of bookings) {
            const event = await Events.findOne({ _id: booking._eventid });
            if (!event) {
                continue;
            }

            //generate one-time QR token once per booking and store it (Philo)
            if (!booking.qrToken) {
                booking.qrToken = crypto.randomBytes(16).toString("hex");
                await booking.save();
            }

            if (Array.isArray(booking.tickets) && booking.tickets.length > 0) {
                for (const ticketType of booking.tickets) {
                    const quantity = Number(ticketType.bookedSeats);

                    if (!Number.isFinite(quantity) || quantity < 1) {
                        continue;
                    }

                    User_events.push({
                        booking_id: booking._id,
                        ticket_code: booking.ticketCode || "",
                        qr_token: booking.qrToken,
                        qr_used: Boolean(booking.qrUsed),
                        scan_url: `${getBackendPublicUrl()}/UserTicket/scan/${booking.qrToken}`,
                        check_in_status: booking.checkInStatus || "Not Checked In",
                        check_in_time: booking.checkInTime || "",
                        event_id: event._id,
                        event_title: event.title,
                        poster_img: event.image,
                        category: event.category,
                        no_seats: quantity,
                        seat_type: ticketType.name,
                        event_status: event.status,
                        time: event.time,
                        date: event.date,
                        rating: booking.Rating,
                        comment: booking.Comment
                    });
                }
            } else {
                const quantity = Number(booking.quantity);

                if (!Number.isFinite(quantity) || quantity < 1) {
                    continue;
                }

                User_events.push({
                    booking_id: booking._id,
                    ticket_code: booking.ticketCode || "",
                    qr_token: booking.qrToken,
                    qr_used: Boolean(booking.qrUsed),
                    scan_url: `${getBackendPublicUrl()}/UserTicket/scan/${booking.qrToken}`,
                    check_in_status: booking.checkInStatus || "Not Checked In",
                    check_in_time: booking.checkInTime || "",
                    event_id: event._id,
                    event_title: event.title,
                    poster_img: event.image,
                    category: event.category,
                    no_seats: quantity,
                    seat_type: booking.tickets[0]?.name || "General Admission",
                    event_status: event.status,
                    time: event.time,
                    date: event.date,
                    rating: booking.Rating,
                    comment: booking.Comment
                });
            }
        }

        console.log(User_events);
        console.log("Got Tickets of user Successfully");
        return res.json(User_events);
    }
    catch (exception) {
        console.log(exception);
        return res.status(500).json({ error: "Failed to get tickets of user" });
    }
})

//One-time QR scan check-in (Philo)
// GET or POST /UserTicket/scan/:qrToken
function formatCheckInTime(date = new Date()) {
    const dayMonth = date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${dayMonth}, ${hours}:${minutes}`;
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function renderScanHtml({ ok, title, message, eventTitle, attendeeName, ticketCode, checkInTime }) {
    const color = ok ? "#1d7a42" : "#b42318";
    const bg = ok ? "#e1f6e8" : "#fde8e8";
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — Tickety</title>
  <style>
    body { font-family: "Segoe UI", Arial, sans-serif; background: #f8f7fb; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
    .card { background: #fff; border-radius: 20px; padding: 28px 26px; max-width: 400px; width: 100%; text-align: center; box-shadow: 0 12px 30px rgba(123,33,137,0.14); border: 1px solid #e7e5ec; }
    .badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: ${bg}; color: ${color}; font-weight: 700; font-size: 13px; margin-bottom: 12px; }
    h1 { margin: 0 0 8px; font-size: 22px; color: #16151c; }
    p { margin: 6px 0; color: #55525e; font-size: 14px; }
    .meta { margin-top: 16px; text-align: left; background: #faf9fc; border-radius: 12px; padding: 12px 14px; font-size: 13px; }
    .meta div { margin: 4px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${ok ? "✓ CHECKED IN" : "✕ INVALID / ALREADY USED"}</div>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    ${eventTitle ? `<div class="meta">
      <div><strong>Event:</strong> ${escapeHtml(eventTitle)}</div>
      ${attendeeName ? `<div><strong>Attendee:</strong> ${escapeHtml(attendeeName)}</div>` : ""}
      ${ticketCode ? `<div><strong>Ticket:</strong> ${escapeHtml(ticketCode)}</div>` : ""}
      ${checkInTime ? `<div><strong>Time:</strong> ${escapeHtml(checkInTime)}</div>` : ""}
    </div>` : ""}
  </div>
</body>
</html>`;
}

async function handleQrScan(req, res) {
    const wantsJson = req.method === "POST" || (req.headers.accept || "").includes("application/json");
    try {
        const qrToken = typeof req.params.qrToken === "string" ? req.params.qrToken.trim() : "";
        if (!qrToken) {
            return wantsJson
                ? res.status(400).json({ error: "Missing QR token." })
                : res.status(400).send(renderScanHtml({ ok: false, title: "Invalid QR Code", message: "No ticket token was provided." }));
        }

        const existing = await Bookings.findOne({ qrToken })
            .populate("_userid", "firstName lastName")
            .populate("_eventid", "title")
            .lean();

        if (!existing) {
            return wantsJson
                ? res.status(404).json({ error: "Ticket QR code not found." })
                : res.status(404).send(renderScanHtml({ ok: false, title: "Ticket Not Found", message: "This QR code does not match any valid ticket." }));
        }

        const eventTitle = existing._eventid?.title || "";
        const attendeeName = existing._userid
            ? [existing._userid.firstName, existing._userid.lastName].filter(Boolean).join(" ").trim()
            : "";

        //atomic one-time check-in so the same QR can never be used twice
        const checkInTime = formatCheckInTime();
        const updated = await Bookings.findOneAndUpdate(
            {
                _id: existing._id,
                qrUsed: { $ne: true },
                checkInStatus: { $ne: "Checked In" }
            },
            {
                $set: {
                    qrUsed: true,
                    checkInStatus: "Checked In",
                    checkInTime
                }
            },
            { returnDocument: "after" }
        ).lean();

        if (!updated) {
            const msg = existing.checkInTime
                ? `This ticket was already checked in (${existing.checkInTime}).`
                : "This one-time QR code has already been used.";
            return wantsJson
                ? res.status(409).json({
                    error: msg,
                    checkInStatus: existing.checkInStatus,
                    checkInTime: existing.checkInTime || ""
                })
                : res.status(409).send(renderScanHtml({
                    ok: false,
                    title: "Already Checked In",
                    message: msg,
                    eventTitle,
                    attendeeName,
                    ticketCode: existing.ticketCode,
                    checkInTime: existing.checkInTime
                }));
        }

        return wantsJson
            ? res.status(200).json({
                message: "Checked in successfully.",
                bookingId: updated._id,
                ticketCode: updated.ticketCode,
                checkInStatus: updated.checkInStatus,
                checkInTime: updated.checkInTime,
                qrUsed: true
            })
            : res.status(200).send(renderScanHtml({
                ok: true,
                title: "Welcome In!",
                message: "This one-time QR code has been scanned and marked Checked In.",
                eventTitle,
                attendeeName,
                ticketCode: updated.ticketCode,
                checkInTime: updated.checkInTime
            }));
    } catch (exception) {
        console.log("QR scan error:", exception);
        return wantsJson
            ? res.status(500).json({ error: "Failed to process QR check-in." })
            : res.status(500).send(renderScanHtml({ ok: false, title: "Server Error", message: "Could not process check-in right now." }));
    }
}

router.get("/scan/:qrToken", handleQrScan);
router.post("/scan/:qrToken", handleQrScan);

//Poll QR check-in status so My Tickets updates right after phone scans (Philo)
router.get("/qr-status/:qrToken", async (req, res) => {
    try {
        const qrToken = typeof req.params.qrToken === "string" ? req.params.qrToken.trim() : "";
        if (!qrToken) {
            return res.status(400).json({ error: "Missing QR token." });
        }
        const booking = await Bookings.findOne({ qrToken })
            .select("qrUsed checkInStatus checkInTime")
            .lean();
        if (!booking) {
            return res.status(404).json({ error: "Ticket not found." });
        }
        return res.json({
            qrUsed: Boolean(booking.qrUsed),
            checkInStatus: booking.checkInStatus || "Not Checked In",
            checkInTime: booking.checkInTime || ""
        });
    } catch (exception) {
        console.log("QR status error:", exception);
        return res.status(500).json({ error: "Failed to check QR status." });
    }
});

//Used to update rating of a ticket
// /UserTicket/:event_title
router.put("/:event_title/rate", authenticateToken, async (req, res) => {
    try {
        const Event = await Events.findOne({ title: req.params.event_title });
        console.log(Event);
        await Bookings.updateOne({ _userid: req.user.sub, _eventid: Event["_id"] }, { Rating: req.body["rating"] });
        console.log("Successfully changed rating");
        res.send("Successfully changed rating");
    }
    catch (exception) {
        console.log(exception);
        res.send("Failed to update rating");
    }
})

//Report organizer (Philo)
// POST /UserTicket/report-organizer
router.post("/report-organizer", authenticateToken, async (req, res) => {
    if (!req.user?.role || req.user.role !== "Attendee") {
        return res.status(403).json({ error: "Only attendees can report an organizer." });
    }

    try {
        const eventId = typeof req.body?.eventId === "string" ? req.body.eventId.trim() : "";
        const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
        const details = typeof req.body?.details === "string" ? req.body.details.trim() : "";

        if (!eventId) {
            return res.status(400).json({ error: "Event ID is required." });
        }
        if (!reason) {
            return res.status(400).json({ error: "Please select or enter a reason for reporting." });
        }

        const event = await Events.findById(eventId).lean();
        if (!event) {
            return res.status(404).json({ error: "Event not found." });
        }

        const booking = await Bookings.findOne({ _userid: req.user.sub, _eventid: event._id }).lean();
        if (!booking) {
            return res.status(403).json({ error: "You can only report organizers of events you booked." });
        }

        const report = new Reports({
            reporterId: req.user.sub,
            reporterRole: "Attendee",
            reportedUserId: event.organizerId || undefined,
            reportedRole: "Organizer",
            eventId: event._id,
            bookingId: booking._id,
            reason,
            details,
            status: "Open"
        });
        await report.save();

        return res.status(201).json({
            report,
            message: "Organizer reported successfully."
        });
    } catch (exception) {
        console.log("Error reporting organizer:", exception);
        return res.status(500).json({ error: "Failed to report organizer." });
    }
});

//post comment to an event
router.post("/:event_title", authenticateToken, async (req, res) => {
    try {
        const UserComment = {
            _userid: req.user.sub,
            Comment: req.body["Comment"]
        }
        const event = await Events.findOne({ title: req.params.event_title })
        //check if user has commented in booking
        const booking = await Bookings.findOne({ _userid: UserComment._userid, _eventid: event._id });
        if (booking.Comment == "") {
            //new comment update booking and insert it in Comments array of event
            await Bookings.updateOne({ _userid: UserComment._userid, _eventid: event._id }, { Comment: UserComment.Comment });
            const All_Comments = event.Comments;
            All_Comments.push(UserComment);
            await Events.updateOne({ title: req.params.event_title }, { Comments: All_Comments });
            console.log("Added comment");
            res.send("Successfully added comment");
        }
        else {
            //User Already Commented update booking and update it in Comments array of event
            await Bookings.updateOne({ _userid: UserComment._userid, _eventid: event._id }, { Comment: UserComment.Comment });
            const All_Comments = event.Comments;
            //if there are duplicate comments we can change any since we don't store comment based on user
            for (const com of All_Comments) {
                if (com._userid == UserComment._userid) {
                    com.Comment = UserComment.Comment;
                    break;
                }
            }
            await Events.updateOne({ title: req.params.event_title }, { Comments: All_Comments });
            console.log("updated comment");
            res.send("Successfully updated comment");
        }
    }
    catch (exception) {
        console.log(exception);
        res.send("Failed to update comment");
    }
})

export default router;