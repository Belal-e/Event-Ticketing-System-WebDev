import mongoose from "mongoose";

//uri to database (loaded from .env - Philo)
const URI = process.env.MONGO_URI || process.env.DATABASE_URI || "<Database uri>";

export async function Database_Connect() {
    try {
        await mongoose.connect(URI);
        console.log("Connected to Database");
    }
    catch (exception) {
        console.log(exception);
    }
}
//Event Schema
const EventsSchema = new mongoose.Schema(
    {
        title: String,
        description: String,
        category: String,
        date: String,
        time: String,
        location: {
            venue: String,
            address: String,
            city: String
        },
        tickets: [
            {
                name: String,
                price: Number,
                totalSeats: Number,
                availableSeats: Number,
                bookedSeats: { type: Number, default: 0 },
            }
        ],
        image: String,
        organizerId: {type: mongoose.Schema.Types.ObjectId, ref: 'Users'},
        status: {
            type: String,
            enum: ["Upcoming", "Finished"]
        },
        createdAt: { type: Date, default: Date.now},
        Rating: { type: Number, default: null }, //Avg Rating from users
        Comments: [
            {
                _userid: { type: mongoose.Schema.Types.ObjectId, ref: 'Users' },
                Comment: String
            }
        ]
    }
)

//User Schema
const UsersSchema = new mongoose.Schema({
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    passwordHash: String,
    role: String,
    profileImage: String,
    createdAt: { type: Date, default: Date.now},
    isActive: Boolean,
})


//Attends Schema
const BookingsSchema = new mongoose.Schema({
    _userid: { type: mongoose.Schema.Types.ObjectId, ref: 'Users' },
    _eventid: { type: mongoose.Schema.Types.ObjectId, ref: 'Events' },
    quantity: Number,
    totalPrice: Number,
    bookingDate: Date,
    status: {
        type: String,
        enum: ["Pending", "Confirmed"]
    },
    paymentStatus: {
        type: String,
        enum: ["Paid", "Unpaid"]
    },
    ticketCode: String,
    tickets: [
            {
                name: String,
                price: Number,
                bookedSeats: { type: Number, default: 0 },
            }
        ],
    Rating: { type: Number, default: null },
    Comment: { type: String, default: "" },
    //check-in fields for OrganizerAnalytics (Philo)
    checkInStatus: {
        type: String,
        enum: ["Checked In", "Not Checked In", "No-Show"],
        default: "Not Checked In"
    },
    checkInTime: { type: String, default: "" },
    //flagging fields for OrganizerAnalytics (Philo)
    flaggedByOrganizer: { type: Boolean, default: false },
    flagReason: { type: String, default: "" },
    //one-time QR fields (Philo)
    qrToken: { type: String, default: "" },
    qrUsed: { type: Boolean, default: false }
})

//Reports Schema (Philo)
const ReportsSchema = new mongoose.Schema({
    reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users', required: true },
    reporterRole: { type: String, enum: ["Organizer", "Attendee"], required: true },
    reportedUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'Users' },
    reportedRole: { type: String, enum: ["Organizer", "Attendee"], required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Events', required: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bookings' },
    reason: { type: String, required: true },
    details: { type: String, default: "" },
    status: { type: String, enum: ["Open", "Reviewed", "Resolved"], default: "Open" },
    createdAt: { type: Date, default: Date.now }
})

export const Events = mongoose.model("Events", EventsSchema);
export const Users = mongoose.model("Users", UsersSchema);
export const Bookings = mongoose.model("Bookings", BookingsSchema);
export const Reports = mongoose.model("Reports", ReportsSchema);