export async function createNewUser(data) {
    const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });

    return response;
}

export async function validateUser(data) {
    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });

    return response;
}

export async function createNewEvent(data) {
    const token = localStorage.getItem("token");
    const headers = { 'Content-Type': 'application/json' };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/event', {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
    })

    return response;
}

export async function deleteEvent(eventId) {
    const token = localStorage.getItem("token");
    const headers = {};

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`/api/event/${eventId}`, {
        method: 'DELETE',
        headers,
    });

    return response;
}