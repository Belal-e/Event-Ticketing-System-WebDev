import sampleEvents from "../../../data_models/data/events.json";
import sampleBookings from "../../../data_models/data/bookings.json";
import sampleUsers from "../../../data_models/data/users.json";
import defaultBanner from "./event-banner.jpg";

export const DEFAULT_ORGANIZER = {
  name: "Cairo Sports Org",
  role: "Organizer",
  avatar: "https://placehold.co/80x80/2a1833/FFFFFF?text=CS",
};

export const DEFAULT_ANALYTICS_DATA = {
  event: {
    _id: "al-ahly-vs-zamalek-2026",
    title: "Al Ahly vs. Zamalek FC",
    category: "SPORTS",
    description:
      "The Egyptian Super Cup showdown live under the lights at Cairo International Stadium.",
    date: "2026-07-11",
    displayDate: "11 July 2026",
    time: "21:00",
    location: {
      venue: "Cairo Intl. Stadium",
      address: "Nasr City",
      city: "Cairo",
    },
    image: defaultBanner,
    currency: "EGP",
    status: "Completed",
    trendText: "+3.4% vs last event",
    tickets: [
      { name: "Category 1", price: 200, totalSeats: 300, availableSeats: 40, bookedSeats: 260 },
      { name: "Category 2", price: 150, totalSeats: 250, availableSeats: 30, bookedSeats: 220 },
      { name: "Category 3", price: 100, totalSeats: 200, availableSeats: 25, bookedSeats: 175 },
      { name: "Category 4", price: 50, totalSeats: 150, availableSeats: 15, bookedSeats: 135 },
      { name: "VIP", price: 500, totalSeats: 50, availableSeats: 10, bookedSeats: 40 },
    ],
  },
  organizer: DEFAULT_ORGANIZER,
  attendees: [
    {
      id: "BKG-82941",
      name: "Ahmed Mansour",
      email: "a.mansour@gmail.com",
      ticketId: "#TKT-82941",
      category: "Category 1",
      seatBlock: "Block 104, Row 5, Seat 12",
      price: 200,
      status: "Checked In",
      checkInTime: "11 July, 18:15",
    },
    {
      id: "BKG-82942",
      name: "Sarah Ibrahim",
      email: "sarah.i@outlook.com",
      ticketId: "#TKT-82942",
      category: "Category 1",
      seatBlock: "Block 102, Row 3, Seat 18",
      price: 200,
      status: "Checked In",
      checkInTime: "11 July, 18:22",
    },
    {
      id: "BKG-82943",
      name: "Mohamed Abdel-Gawad",
      email: "m.gawad@gmail.com",
      ticketId: "#TKT-82943",
      category: "Category 2",
      seatBlock: "Block 302, Row 11, Seat 4",
      price: 150,
      status: "Checked In",
      checkInTime: "11 July, 18:30",
    },
    {
      id: "BKG-82944",
      name: "Youssef Hassan",
      email: "y.hassan@yahoo.com",
      ticketId: "#TKT-82944",
      category: "Category 3",
      seatBlock: "Block 218, Row 8, Seat 21",
      price: 100,
      status: "Not Checked In",
      checkInTime: "",
    },
    {
      id: "BKG-82945",
      name: "Fatma El-Sayed",
      email: "fatma.sayed@gmail.com",
      ticketId: "#TKT-82945",
      category: "Category 4",
      seatBlock: "Block 508, Row 14, Seat 7",
      price: 50,
      status: "Checked In",
      checkInTime: "11 July, 18:45",
    },
    {
      id: "BKG-82946",
      name: "Omar El-Kady",
      email: "o.kady@gmail.com",
      ticketId: "#TKT-82946",
      category: "Category 1",
      seatBlock: "Block 125, Row 2, Seat 1",
      price: 200,
      status: "Checked In",
      checkInTime: "11 July, 18:50",
    },
    {
      id: "BKG-82947",
      name: "Nour El-Din",
      email: "nour.din@gmail.com",
      ticketId: "#TKT-82947",
      category: "Category 2",
      seatBlock: "Block 314, Row 12, Seat 15",
      price: 150,
      status: "Not Checked In",
      checkInTime: "",
    },
    {
      id: "BKG-82948",
      name: "Khaled Samir",
      email: "k.samir@gmail.com",
      ticketId: "#TKT-82948",
      category: "VIP",
      seatBlock: "VIP Box A, Row 1, Seat 4",
      price: 500,
      status: "Checked In",
      checkInTime: "11 July, 18:55",
    },
    {
      id: "BKG-82949",
      name: "Mona Adel",
      email: "mona.adel@outlook.com",
      ticketId: "#TKT-82949",
      category: "Category 3",
      seatBlock: "Block 220, Row 6, Seat 9",
      price: 100,
      status: "No-Show",
      checkInTime: "",
    },
    {
      id: "BKG-82950",
      name: "Karim Mostafa",
      email: "karim.m@yahoo.com",
      ticketId: "#TKT-82950",
      category: "Category 4",
      seatBlock: "Block 510, Row 9, Seat 14",
      price: 50,
      status: "Checked In",
      checkInTime: "11 July, 19:02",
    },
  ],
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
  const source = rawEvent || DEFAULT_ANALYTICS_DATA.event;
  const rawLocation = source.location;
  const location =
    rawLocation && typeof rawLocation === "object"
      ? {
          venue: String(rawLocation.venue || "").trim(),
          address: String(rawLocation.address || "").trim(),
          city: String(rawLocation.city || "").trim(),
        }
      : {
          venue: String(source.venue || rawLocation || "").trim(),
          address: String(source.address || "").trim(),
          city: String(source.city || "").trim(),
        };

  return {
    _id: String(source._id || source.id || "event-analytics"),
    title: String(source.title || source.name || "Untitled Event"),
    category: String(source.category || "EVENT").toUpperCase(),
    description: String(source.description || ""),
    date: String(source.date || ""),
    displayDate: source.displayDate || formatDisplayDate(source.date),
    time: String(source.time || source.startTime || ""),
    location,
    image:
      String(source.image || source.poster || source.posterUrl || "").trim() ||
      defaultBanner,
    currency: String(source.currency || "EGP"),
    status: String(source.status || "Upcoming"),
    trendText: String(source.trendText || "Live registrations"),
    tickets: Array.isArray(source.tickets) ? source.tickets : [],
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

export function normalizeAttendee(booking, usersById = {}) {
  const rawUser =
    booking._userid && typeof booking._userid === "object"
      ? booking._userid
      : booking.user && typeof booking.user === "object"
      ? booking.user
      : null;

  const userIdKey =
    typeof booking._userid === "string"
      ? booking._userid
      : typeof booking.userId === "string"
      ? booking.userId
      : "";

  const user = rawUser || usersById[userIdKey] || null;
  const fullName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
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
    email: String(booking.email || user?.email || "—"),
    ticketId,
    category,
    seatBlock,
    price,
    status,
    checkInTime,
  };
}

function readLocalStorageEvent(eventId) {
  if (typeof window === "undefined") return null;
  try {
    const keys = ["tickety_events", "events", "createdEvents"];
    for (const key of keys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const match = parsed.find(
          (item) => String(item?._id ?? item?.id) === String(eventId)
        );
        if (match) return match;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function buildUsersMap(usersList) {
  return usersList.reduce((acc, user) => {
    if (user && user._id) acc[String(user._id)] = user;
    return acc;
  }, {});
}

export async function fetchEventAnalytics(eventId, { signal } = {}) {
  const usersById = buildUsersMap(sampleUsers);

  // 1. Try backend endpoints when eventId is specified
  if (eventId) {
    try {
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
          attendees: rawBookings.map((b) => normalizeAttendee(b, usersById)),
          organizer: payload.organizer || DEFAULT_ORGANIZER,
          source: "api",
        };
      }

      const [eventRes, bookingsRes] = await Promise.all([
        fetch(`/api/event/${encodeURIComponent(eventId)}`, { headers, signal }),
        fetch(`/api/event/${encodeURIComponent(eventId)}/bookings`, {
          headers,
          signal,
        }),
      ]);

      if (eventRes.ok) {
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
        }

        return {
          event: normalizeEvent(rawEvent),
          attendees: rawBookings.map((b) => normalizeAttendee(b, usersById)),
          organizer: DEFAULT_ORGANIZER,
          source: "api",
        };
      }
    } catch {
      // Backend offline or route not mounted yet — fall back cleanly
    }

    // 2. Fallback to localStorage event created/edited in organizer-app
    const localEvent = readLocalStorageEvent(eventId);
    if (localEvent) {
      const matchingBookings = sampleBookings.filter(
        (b) => String(b.eventId) === String(eventId)
      );
      return {
        event: normalizeEvent(localEvent),
        attendees: matchingBookings.map((b) => normalizeAttendee(b, usersById)),
        organizer: DEFAULT_ORGANIZER,
        source: "localStorage",
      };
    }

    // 3. Fallback to sample JSON data models
    const sampleEvent = sampleEvents.find(
      (item) => String(item._id) === String(eventId)
    );
    if (sampleEvent) {
      const matchingBookings = sampleBookings.filter(
        (b) => String(b.eventId) === String(sampleEvent._id)
      );
      const orgUser = usersById[String(sampleEvent.organizerId)];
      return {
        event: normalizeEvent(sampleEvent),
        attendees: matchingBookings.map((b) => normalizeAttendee(b, usersById)),
        organizer: orgUser
          ? {
              name: `${orgUser.firstName} ${orgUser.lastName}`,
              role: orgUser.role || "Organizer",
              avatar: DEFAULT_ORGANIZER.avatar,
            }
          : DEFAULT_ORGANIZER,
        source: "sample",
      };
    }
  }

  // 4. Default mockup fallback for standalone preview
  return {
    event: normalizeEvent(DEFAULT_ANALYTICS_DATA.event),
    attendees: DEFAULT_ANALYTICS_DATA.attendees.map((row) => ({ ...row })),
    organizer: DEFAULT_ORGANIZER,
    source: "default",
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
    return { ok: response.ok, synced: response.ok };
  } catch {
    // Allow optimistic local update when backend endpoint is not ready yet
    return { ok: true, synced: false };
  }
}
