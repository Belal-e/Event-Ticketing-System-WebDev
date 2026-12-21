import defaultBanner from "./event-banner.jpg";

export const DEFAULT_ORGANIZER = {
  name: "Organizer",
  role: "Organizer",
  avatar: "https://placehold.co/80x80/2a1833/FFFFFF?text=OR",
};

function getAuthHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("token");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return "Date TBA";
  const match = dateStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return dateStr;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return dateStr;
  }

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatCheckInTimestamp(date = new Date()) {
  const dayMonth = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
  });
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${dayMonth}, ${hours}:${minutes}`;
}

export function normalizeEvent(rawEvent) {
  const rawLocation = rawEvent.location;
  const location =
    rawLocation && typeof rawLocation === "object"
      ? {
          venue: String(rawLocation.venue || "").trim(),
          address: String(rawLocation.address || "").trim(),
          city: String(rawLocation.city || "").trim(),
        }
      : {
          venue: String(rawEvent.venue || rawLocation || "").trim(),
          address: String(rawEvent.address || "").trim(),
          city: String(rawEvent.city || "").trim(),
        };

  return {
    _id: String(rawEvent._id || rawEvent.id || ""),
    title: String(rawEvent.title || rawEvent.name || "Untitled Event"),
    category: String(rawEvent.category || "EVENT").toUpperCase(),
    description: String(rawEvent.description || ""),
    date: String(rawEvent.date || ""),
    displayDate: rawEvent.displayDate || formatDisplayDate(rawEvent.date),
    time: String(rawEvent.time || rawEvent.startTime || ""),
    location,
    image:
      String(rawEvent.image || rawEvent.poster || rawEvent.posterUrl || "").trim() ||
      defaultBanner,
    currency: String(rawEvent.currency || "EGP"),
    status: String(rawEvent.status || "Upcoming"),
    trendText: String(rawEvent.trendText || "Live registrations"),
    tickets: Array.isArray(rawEvent.tickets) ? rawEvent.tickets : [],
  };
}

function normalizeCheckInStatus(booking) {
  const raw = String(booking.checkInStatus || booking.attendanceStatus || "").trim();
  if (raw === "Checked In" || raw === "Not Checked In" || raw === "No-Show") {
    return raw;
  }
  if (booking.checkedIn === true) return "Checked In";
  if (booking.noShow === true || booking.flaggedNoShow === true) return "No-Show";

  const bookingStatus = String(booking.status || "").trim();
  if (bookingStatus === "Checked In" || bookingStatus === "Checked-In") {
    return "Checked In";
  }
  if (bookingStatus === "No-Show" || bookingStatus === "NoShow") {
    return "No-Show";
  }
  return "Not Checked In";
}

export function normalizeAttendee(booking) {
  const rawUser =
    booking._userid && typeof booking._userid === "object"
      ? booking._userid
      : booking.user && typeof booking.user === "object"
      ? booking.user
      : null;

  const fullName = rawUser
    ? [rawUser.firstName, rawUser.lastName].filter(Boolean).join(" ").trim()
    : "";

  const firstTicket =
    Array.isArray(booking.tickets) && booking.tickets.length > 0
      ? booking.tickets[0]
      : null;

  const category = String(
    firstTicket?.name ||
      booking.SeatCategory ||
      booking.seatCategory ||
      booking.category ||
      "General Admission"
  ).trim();

  const quantity = Math.max(1, Number(booking.quantity ?? firstTicket?.bookedSeats ?? 1));
  const seatBlock = String(
    booking.seatBlock ||
      booking.seat ||
      `${quantity} ${quantity === 1 ? "ticket" : "tickets"}`
  ).trim();

  const rawTicketCode = String(
    booking.ticketCode || booking.ticketId || booking._id || "TKT"
  ).trim();
  const ticketId = rawTicketCode.startsWith("#")
    ? rawTicketCode
    : `#${rawTicketCode}`;

  const price = Math.max(
    0,
    Number(booking.totalPrice ?? booking.price ?? firstTicket?.price ?? 0)
  );

  const status = normalizeCheckInStatus(booking);
  const checkInTime =
    booking.checkInTime ||
    (status === "Checked In" && booking.bookingDate
      ? formatCheckInTimestamp(new Date(booking.bookingDate))
      : "");

  return {
    id: String(booking._id || booking.id || ticketId),
    name: String(booking.name || booking.attendeeName || fullName || "Guest Attendee"),
    email: String(booking.email || rawUser?.email || "—"),
    ticketId,
    category,
    seatBlock,
    price,
    status,
    checkInTime,
    flaggedByOrganizer: Boolean(booking.flaggedByOrganizer),
    flagReason: String(booking.flagReason || ""),
  };
}

export async function fetchEventAnalytics(eventId, { signal } = {}) {
  if (!eventId) {
    throw new Error("Missing event ID. Open /events/<eventId>/analytics.");
  }

  const headers = getAuthHeaders();

  const analyticsRes = await fetch(
    `/api/event/${encodeURIComponent(eventId)}/analytics`,
    { headers, signal }
  );

  if (analyticsRes.ok) {
    const payload = await analyticsRes.json();
    const rawEvent = payload.event || payload;
    const rawBookings = Array.isArray(payload.bookings)
      ? payload.bookings
      : Array.isArray(payload.attendees)
      ? payload.attendees
      : [];

    return {
      event: normalizeEvent(rawEvent),
      attendees: rawBookings.map((b) => normalizeAttendee(b)),
      organizer: payload.organizer
        ? {
            name: payload.organizer.name || DEFAULT_ORGANIZER.name,
            role: payload.organizer.role || DEFAULT_ORGANIZER.role,
            avatar: payload.organizer.avatar || DEFAULT_ORGANIZER.avatar,
          }
        : DEFAULT_ORGANIZER,
      source: "api",
    };
  }

  if (analyticsRes.status === 401 || analyticsRes.status === 403) {
    const errBody = await analyticsRes.json().catch(() => ({}));
    throw new Error(
      errBody?.error ||
        `Organizer login required to view analytics (HTTP ${analyticsRes.status}).`
    );
  }

  if (analyticsRes.status !== 404) {
    const errBody = await analyticsRes.json().catch(() => ({}));
    throw new Error(
      errBody?.error || `Failed to load analytics (HTTP ${analyticsRes.status}).`
    );
  }

  const [eventRes, bookingsRes] = await Promise.all([
    fetch(`/api/event/${encodeURIComponent(eventId)}`, { headers, signal }),
    fetch(`/api/event/${encodeURIComponent(eventId)}/bookings`, {
      headers,
      signal,
    }),
  ]);

  if (!eventRes.ok) {
    const errBody = await eventRes.json().catch(() => ({}));
    throw new Error(
      errBody?.error || `Event not found (HTTP ${eventRes.status}).`
    );
  }

  const eventJson = await eventRes.json();
  const rawEvent = eventJson.event || eventJson;
  let rawBookings = [];

  if (bookingsRes.ok) {
    const bookingsJson = await bookingsRes.json();
    rawBookings = Array.isArray(bookingsJson.bookings)
      ? bookingsJson.bookings
      : Array.isArray(bookingsJson)
      ? bookingsJson
      : [];
  } else if (bookingsRes.status === 401 || bookingsRes.status === 403) {
    const errBody = await bookingsRes.json().catch(() => ({}));
    throw new Error(
      errBody?.error ||
        `Organizer login required to view bookings (HTTP ${bookingsRes.status}).`
    );
  }

  return {
    event: normalizeEvent(rawEvent),
    attendees: rawBookings.map((b) => normalizeAttendee(b)),
    organizer: DEFAULT_ORGANIZER,
    source: "api",
  };
}

export async function updateAttendeeStatus(
  eventId,
  attendeeId,
  nextStatus,
  checkInTime
) {
  try {
    const response = await fetch(
      `/api/bookings/${encodeURIComponent(attendeeId)}/checkin`,
      {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          eventId,
          status: nextStatus,
          checkInTime,
        }),
      }
    );

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      return {
        ok: false,
        synced: false,
        error: errBody?.error || `Update failed (HTTP ${response.status}).`,
      };
    }

    return { ok: true, synced: true, error: "" };
  } catch {
    return {
      ok: false,
      synced: false,
      error: "Could not connect to the backend server.",
    };
  }
}

export async function reportAttendee(eventId, bookingId, reason, details = "") {
  try {
    const response = await fetch(
      `/api/bookings/${encodeURIComponent(bookingId)}/report-attendee`,
      {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ eventId, reason, details }),
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        error: data?.error || `Report failed (HTTP ${response.status}).`,
      };
    }

    return { ok: true, report: data.report, booking: data.booking, error: "" };
  } catch {
    return {
      ok: false,
      error: "Could not connect to the backend server.",
    };
  }
}
