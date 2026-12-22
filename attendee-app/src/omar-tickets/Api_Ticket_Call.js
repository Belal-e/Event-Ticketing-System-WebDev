function getAuthHeaders(headers = {}) {
    const token = localStorage.getItem("token");

    return {
        ...headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
}

export async function Load_Tickets(){
    const token = localStorage.getItem("token");
    if (!token) {
        throw new Error("Authentication required.");
    }

    const response = await fetch(`/api/UserTicket/`, {
        headers: getAuthHeaders()
    });

    if (!response.ok) {
        const error = await response.json().catch(() => null);
        throw new Error(error?.error || `Failed to load tickets (${response.status})`);
    }

    return response.json();
}

export async function Rating(event_name,star_rating){
    try{
        console.log(star_rating);
        const response = await fetch(`/api/UserTicket/${encodeURIComponent(event_name)}/rate`,
            {
                method: "PUT",
                headers: getAuthHeaders({
                    "Content-Type": "application/json",
                }),
                body: JSON.stringify({rating: star_rating})
            }
        );
        if(response.ok){
            const data = await response.json();
            return data;
        }
    }
    catch(e){
        console.log("Failed to Change rating");
    }
}

//events will contain Userid concatinated with event id

//Note: Whoever is doing booking should do what I just did but store it in database of booking

//Generate one-time QR image URL (Philo)
export function Generate_QR(data){
    try{
        return `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(data)}&size=180x180`
    }
    catch(exception){
        console.log(exception);
    }
}

//Scan one-time QR code to mark ticket Checked In in database (Philo)
export async function Scan_Ticket_QR(qrToken) {
    try {
        const response = await fetch(`/api/UserTicket/scan/${encodeURIComponent(qrToken)}`, {
            method: "POST",
            headers: {
                Accept: "application/json",
            },
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            return {
                ok: false,
                status: response.status,
                error: data?.error || `Scan failed (${response.status}).`,
                checkInTime: data?.checkInTime || "",
            };
        }

        return { ok: true, data, error: "" };
    } catch {
        return {
            ok: false,
            error: "Could not connect to the backend server.",
        };
    }
}

export async function Post_Comment(Comment,Event_title){
    try{
        const UserComment = {Comment: Comment};
        await fetch(`/api/UserTicket/${encodeURIComponent(Event_title)}`,
            {method: "POST",
                headers: getAuthHeaders({
                    "Content-Type": "application/json",
                }),
                body: JSON.stringify(UserComment)
            }
        )
    }
    catch(exception){
        console.log(exception);
    }
}

//Report organizer (Philo)
export async function Report_Organizer(eventId, reason, details = "") {
    try {
        const response = await fetch(`/api/UserTicket/report-organizer`, {
            method: "POST",
            headers: getAuthHeaders({
                "Content-Type": "application/json",
            }),
            body: JSON.stringify({ eventId, reason, details }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            return {
                ok: false,
                error: data?.error || `Failed to report organizer (${response.status}).`,
            };
        }

        return { ok: true, data, error: "" };
    } catch {
        return {
            ok: false,
            error: "Could not connect to the backend server.",
        };
    }
}