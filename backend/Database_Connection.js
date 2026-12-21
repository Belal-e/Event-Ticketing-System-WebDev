import mongoose from "mongoose";


//uri to database
const URI = "<Database uri>" //replace with your database uri here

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
        _id: String,
        title: String,
        description: String,
        category: String,
        date: String, //Make it date later if needed
        startTime: String, //Make it date later if needed
        endTime: String, //Make it date later if needed
        location: {
            venue: String,
            address: String,
            city: String
        },
        price: Number,
        totalTickets: Number,
        availableTickets: Number,
        image: String,
        organizerId: String,
        status: {
            type: String,
            enum: ["Upcoming", "Finished"]
        },
        createdAt: String, //Make it date later if needed
        Rating: { type: Number, default: null }, //Avg Rating from users
        Comments: [
            {
                Userid: String,
                Comment: String
            }
        ]
    }
)

//User Schema
const UsersSchema = new mongoose.Schema({
    _id: String,
    firstName: String,
    lastName: String,
    email: String,
    phone: String,
    passwordHash: String,
    role: String,
    profileImage: String,
    createdAt: Date,
    isActive: Boolean,
})


//Attends Schema
const BookingsSchema = new mongoose.Schema({
    _id: String,
    _userid: { type: String, ref: 'Users' },
    _eventid: { type: String, ref: 'Events' },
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
    SeatCategory: String,
    Rating: { type: Number, default: null },
    Comment: { type: String, default: "" }
})

export const Events = mongoose.model("Events", EventsSchema);
export const Users = mongoose.model("Users", UsersSchema);
export const Bookings = mongoose.model("Bookings", BookingsSchema);