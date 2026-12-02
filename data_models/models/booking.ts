
export interface Booking {
    _id: string;
    userId: string;
    eventId: string;
    quantity: number;
    totalPrice: number;
    bookingDate: string;
    status: "Pending" | "Confirmed" | "Cancelled";
    paymentStatus: "Unpaid" | "Paid" | "Refunded";
    ticketCode: string;
}
