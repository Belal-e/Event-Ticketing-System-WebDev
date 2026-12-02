export interface User {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    passwordHash: string;
    role: "Customer" | "Organizer" | "Admin";
    profileImage: string;
    createdAt: string;
    isActive: boolean;
}
