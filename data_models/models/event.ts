export interface Event {
    _id: string;
    title: string;
    description: string;
    category: "Concert" | "Conference" | "Sports" | "Theater" | "Exhibition" | "Festival";
    date: string;
    startTime: string;
    endTime: string;
    location: {
        venue: string;
        address: string;
        city: string;
    };
    price: number;
    totalTickets: number;
    availableTickets: number;
    image: string;
    organizerId: string;
    status: "Upcoming" | "Ongoing" | "Completed" | "Cancelled";
    createdAt: string;
}