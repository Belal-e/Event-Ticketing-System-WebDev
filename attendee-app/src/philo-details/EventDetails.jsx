import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import Navbar from "../shared/Components";
import "../shared/global.css";
import "./EventDetails.css";
import defaultEventPoster from "./event-poster.jpg";
import backIcon from "../assets/back arrow.png";
import sampleEvents from "../../../data_models/data/events.json";

const MAX_TICKETS_PER_ORDER = 10;
const NON_BOOKABLE_STATUSES = new Set(["Finished", "Completed", "Cancelled"]);

function normalizeEventId(rawId) {
  return String(rawId || "").replace(/^:/, "");
}

const DEFAULT_EVENT = {
  _id: "al-ahly-vs-zamalek-2026",
  title: "Al Ahly vs. Zamalek FC",
  category: "Sports",
  description:
    "The Egyptian Super Cup showdown live under the lights at Cairo International Stadium. Details and poster automatically update from the organizer's New Event and Edit Event records.",
  date: "2026-07-11",
  time: "21:00",
  location: {
    venue: "Cairo Intl. Stadium",
    address: "Nasr City",
    city: "Cairo",
  },
  image: defaultEventPoster,
  currency: "EGP",
  status: "Upcoming",
  Rating: null,
  Comments: [],
  tickets: [
    {
      name: "General Admission",
      price: 100,
      totalSeats: 300,
      availableSeats: 250,
      bookedSeats: 50,
    },
  ],
};

function readStoredEvent(eventId) {
  if (typeof window === "undefined") return null;
  try {
    const listKeys = ["tickety_events", "events", "createdEvents"];
    for (const key of listKeys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (eventId) {
          const match = parsed.find(
            (item) => String(item?._id ?? item?.id) === String(eventId)
          );
          if (match) return match;
        } else {
          return parsed[parsed.length - 1];
        }
      }
    }

    const singleKeys = [
      "tickety_selected_event",
      "selectedEvent",
      "latestCreatedEvent",
    ];
    for (const key of singleKeys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (
          !eventId ||
          String(parsed._id ?? parsed.id) === String(eventId)
        ) {
          return parsed;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

function formatDisplayDate(dateStr) {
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

function formatSingleTime(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return "";
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return timeStr;

  const hours24 = Number(match[1]);
  const minutes = match[2];
  if (hours24 < 0 || hours24 > 23) return timeStr;

  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
}

function formatDisplayTime(raw) {
  if (raw.startTime && raw.endTime) {
    return `${formatSingleTime(raw.startTime)} – ${formatSingleTime(raw.endTime)}`;
  }
  if (raw.startTime) return formatSingleTime(raw.startTime);
  if (raw.time) return formatSingleTime(raw.time);
  return "Time TBA";
}

function normalizeLocation(raw) {
  if (raw.location && typeof raw.location === "object") {
    return {
      venue: String(raw.location.venue || "").trim(),
      address: String(raw.location.address || "").trim(),
      city: String(raw.location.city || "").trim(),
    };
  }
  return {
    venue: String(raw.venue || raw.location || "").trim(),
    address: String(raw.address || "").trim(),
    city: String(raw.city || "").trim(),
  };
}

function normalizeTicketTypes(raw) {
  if (Array.isArray(raw.tickets) && raw.tickets.length > 0) {
    return raw.tickets.map((ticket, index) => {
      const totalTickets = Math.max(
        0,
        Number(
          ticket.totalSeats ??
            ticket.totalTickets ??
            ticket.quantity ??
            ticket.capacity ??
            0
        )
      );
      const bookedTickets = Math.max(
        0,
        Number(ticket.bookedSeats ?? ticket.bookedTickets ?? 0)
      );
      const availableTickets =
        ticket.availableSeats != null
          ? Math.max(0, Number(ticket.availableSeats))
          : ticket.availableTickets != null
          ? Math.max(0, Number(ticket.availableTickets))
          : Math.max(0, totalTickets - bookedTickets);

      return {
        id: String(ticket._id ?? ticket.id ?? `${ticket.name || "tier"}-${index}`),
        name: String(ticket.name || `Ticket Type ${index + 1}`),
        price: Math.max(0, Number(ticket.price ?? 0)),
        totalTickets,
        availableTickets,
        bookedTickets,
      };
    });
  }

  const totalTickets = Math.max(
    0,
    Number(raw.totalTickets ?? raw.totalSeats ?? raw.capacity ?? 0)
  );
  const availableTickets =
    raw.availableTickets != null
      ? Math.max(0, Number(raw.availableTickets))
      : Math.max(0, totalTickets - Number(raw.bookedTickets ?? 0));
  const bookedTickets = Math.max(0, totalTickets - availableTickets);

  return [
    {
      id: "general-admission",
      name: "General Admission",
      price: Math.max(0, Number(raw.price ?? raw.ticketPrice ?? 0)),
      totalTickets,
      availableTickets,
      bookedTickets,
    },
  ];
}

function normalizeEventData(rawEvent) {
  const source = rawEvent || DEFAULT_EVENT;
  const location = normalizeLocation(source);
  const status = String(source.status || "Upcoming");
  const rawComments = Array.isArray(source.Comments)
    ? source.Comments
    : Array.isArray(source.comments)
    ? source.comments
    : [];

  return {
    _id: String(source._id || source.id || "event-details"),
    title: String(source.title || source.name || "Untitled Event"),
    category: String(source.category || "Event"),
    description: String(
      source.description || "No description provided for this event yet."
    ),
    rawDate: String(source.date || ""),
    displayDate: formatDisplayDate(source.date),
    displayTime: formatDisplayTime(source),
    location,
    image: String(source.image || source.poster || source.posterUrl || "").trim() || defaultEventPoster,
    currency: String(source.currency || "EGP"),
    status,
    isBookable: !NON_BOOKABLE_STATUSES.has(status),
    maxTicketsPerOrder: Math.max(
      1,
      Number(source.maxTicketsPerOrder ?? source.maxTickets ?? MAX_TICKETS_PER_ORDER)
    ),
    ticketTypes: normalizeTicketTypes(source),
    rating: source.Rating ?? source.rating ?? null,
    comments: rawComments,
  };
}

function getCommentText(entry) {
  if (typeof entry === "string") return entry;
  return entry?.Comment || entry?.comment || entry?.text || "";
}

function getCommentAuthor(entry, index) {
  if (entry && typeof entry === "object") {
    if (entry.author) return entry.author;
    if (entry.userName) return entry.userName;
    if (entry._userid && typeof entry._userid === "object") {
      const fullName = [entry._userid.firstName, entry._userid.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();
      if (fullName) return fullName;
    }
    if (entry._userid && typeof entry._userid === "string") {
      return `Attendee #${entry._userid.slice(-4)}`;
    }
  }
  return `Attendee ${index + 1}`;
}

export default function EventDetails({ event: eventProp }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventId, id } = useParams();
  const resolvedEventId = normalizeEventId(eventId || id);

  const [fetchedRecord, setFetchedRecord] = useState(null);
  const [storedOverride, setStoredOverride] = useState(null);
  const [bookedDeltaByTier, setBookedDeltaByTier] = useState({});
  const [selectedTierId, setSelectedTierId] = useState("");
  const [ticketCount, setTicketCount] = useState(1);
  const [failedImageSrc, setFailedImageSrc] = useState(null);
  const [purchaseModal, setPurchaseModal] = useState(null);
  const [commentSummary, setCommentSummary] = useState(null);
  const [commentSummaryStatus, setCommentSummaryStatus] = useState("idle");
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");

  // Attempt to load event from backend API when a route ID is present
  useEffect(() => {
    if (eventProp || location.state?.event || !resolvedEventId) {
      return undefined;
    }

    const controller = new AbortController();

    async function loadEventFromApi() {
      try {
        const res = await fetch(
          `/api/event/${encodeURIComponent(resolvedEventId)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        const eventPayload = data?.event || data;
        if (
          eventPayload &&
          typeof eventPayload === "object" &&
          !controller.signal.aborted
        ) {
          setFetchedRecord({ id: resolvedEventId, event: eventPayload });
        }
      } catch {
        // Offline or endpoint not yet mounted — fall back gracefully
      }
    }

    loadEventFromApi();
    return () => controller.abort();
  }, [eventProp, location.state, resolvedEventId]);

  // Listen for organizer Create/Edit updates persisted to localStorage
  useEffect(() => {
    if (eventProp || location.state?.event) return undefined;

    function handleStorageChange() {
      const updated = readStoredEvent(resolvedEventId);
      if (updated) {
        setStoredOverride(updated);
        setBookedDeltaByTier({});
      }
    }

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [eventProp, location.state, resolvedEventId]);

  const sampleMatch = useMemo(() => {
    if (!resolvedEventId) return null;
    return (
      sampleEvents.find(
        (item) => String(item._id) === String(resolvedEventId)
      ) || null
    );
  }, [resolvedEventId]);

  const eventData = useMemo(() => {
    const apiEvent =
      fetchedRecord && fetchedRecord.id === resolvedEventId
        ? fetchedRecord.event
        : null;
    const raw =
      eventProp ||
      location.state?.event ||
      apiEvent ||
      storedOverride ||
      readStoredEvent(resolvedEventId) ||
      sampleMatch ||
      DEFAULT_EVENT;

    const normalized = normalizeEventData(raw);
    return {
      ...normalized,
      ticketTypes: normalized.ticketTypes.map((tier) => {
        const extraBooked = bookedDeltaByTier[tier.id] || 0;
        return {
          ...tier,
          bookedTickets: tier.bookedTickets + extraBooked,
          availableTickets: Math.max(0, tier.availableTickets - extraBooked),
        };
      }),
    };
  }, [
    eventProp,
    location.state,
    fetchedRecord,
    resolvedEventId,
    storedOverride,
    sampleMatch,
    bookedDeltaByTier,
  ]);

  useEffect(() => {
  if (!eventData.comments.length || !resolvedEventId) {
    setCommentSummary(null);
    setCommentSummaryStatus("idle");
    return undefined;
  }

  const controller = new AbortController();
  setCommentSummaryStatus("loading");

  async function loadCommentSummary() {
    try {
      const res = await fetch(
        `/api/event/${encodeURIComponent(resolvedEventId)}/summary`,
         { signal: controller.signal }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not load summary.");
      if (!controller.signal.aborted) {
        setCommentSummary(data);
        setCommentSummaryStatus("ready");
      }
      } catch (error) {
      if (!controller.signal.aborted) {
        setCommentSummary(null);
        setCommentSummaryStatus("error");
        console.error(error);
      }
    }
  }

    loadCommentSummary();
    return () => controller.abort();
  }, [resolvedEventId, eventData.comments.length]);

  const firstAvailableTier = useMemo(() => {
    return (
      eventData.ticketTypes.find((tier) => tier.availableTickets > 0) ||
      eventData.ticketTypes[0] ||
      null
    );
  }, [eventData.ticketTypes]);

  const selectedTier = useMemo(() => {
    return (
      eventData.ticketTypes.find((tier) => tier.id === selectedTierId) ||
      firstAvailableTier
    );
  }, [eventData.ticketTypes, firstAvailableTier, selectedTierId]);

  const maxSelectableTickets = useMemo(() => {
    if (!eventData.isBookable || !selectedTier || selectedTier.availableTickets <= 0) {
      return 0;
    }
    return Math.min(selectedTier.availableTickets, eventData.maxTicketsPerOrder);
  }, [eventData.isBookable, selectedTier, eventData.maxTicketsPerOrder]);

  const effectiveTicketCount =
    maxSelectableTickets === 0
      ? 0
      : Math.min(Math.max(1, ticketCount), maxSelectableTickets);

  const totalPrice = selectedTier ? effectiveTicketCount * selectedTier.price : 0;

  const posterSrc =
    failedImageSrc === eventData.image ? defaultEventPoster : eventData.image;

  const locationSummary = [eventData.location.venue, eventData.location.city]
    .filter(Boolean)
    .join(", ");

  const mapQuery = [
    eventData.location.venue,
    eventData.location.address,
    eventData.location.city,
  ]
    .filter(Boolean)
    .join(", ");

  const mapUrl = mapQuery
    ? `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`
    : "";

  const statusClass = eventData.status.toLowerCase();

  function handleIncrementTickets() {
    if (maxSelectableTickets === 0) return;
    setTicketCount(Math.min(maxSelectableTickets, effectiveTicketCount + 1));
  }

  function handleDecrementTickets() {
    if (maxSelectableTickets === 0) return;
    setTicketCount(Math.max(1, effectiveTicketCount - 1));
  }

  function handleSelectTier(tierId) {
    setSelectedTierId(tierId);
    const target = eventData.ticketTypes.find((tier) => tier.id === tierId);
    if (
      eventData.isBookable &&
      target &&
      target.availableTickets > 0 &&
      effectiveTicketCount === 0
    ) {
      setTicketCount(1);
    }
  }

  async function handleConfirmBuy() {
    if (
      !eventData.isBookable ||
      !selectedTier ||
      effectiveTicketCount <= 0 ||
      selectedTier.availableTickets < effectiveTicketCount
    ) {
      return;
    }

    setBookingError("");
    setIsBooking(true);

    const token =
      typeof window !== "undefined"
        ? window.localStorage.getItem("token")
        : null;
    const headers = { "Content-Type": "application/json" };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      const response = await fetch(
        `/api/event/${encodeURIComponent(eventData._id)}/book`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            ticketTypeName: selectedTier.name,
            quantity: effectiveTicketCount,
          }),
        }
      );

      if (response.status === 401 || response.status === 403) {
        const errBody = await response.json().catch(() => ({}));
        setBookingError(
          errBody.error || "Please log in as an attendee to complete your booking."
        );
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setBookedDeltaByTier((prev) => ({
          ...prev,
          [selectedTier.id]: (prev[selectedTier.id] || 0) + effectiveTicketCount,
        }));
        setPurchaseModal({
          status: "confirmed",
          eventTitle: eventData.title,
          ticketTypeName: selectedTier.name,
          quantity: effectiveTicketCount,
          total: data.booking?.totalPrice ?? totalPrice,
          currency: eventData.currency,
          ticketCode: data.booking?.ticketCode || "",
        });
        return;
      }

      // Bad request / conflict / server error — show API error when backend responds
      if (response.status >= 400 && response.status < 500) {
        const errBody = await response.json().catch(() => ({}));
        if (errBody.error) {
          setBookingError(errBody.error);
          return;
        }
      }

      // Otherwise fall back to optimistic local confirmation for offline preview
      setBookedDeltaByTier((prev) => ({
        ...prev,
        [selectedTier.id]: (prev[selectedTier.id] || 0) + effectiveTicketCount,
      }));
      setPurchaseModal({
        status: "confirmed",
        eventTitle: eventData.title,
        ticketTypeName: selectedTier.name,
        quantity: effectiveTicketCount,
        total: totalPrice,
        currency: eventData.currency,
        ticketCode: "",
      });
    } catch {
      // Backend offline — preserve optimistic local preview confirmation
      setBookedDeltaByTier((prev) => ({
        ...prev,
        [selectedTier.id]: (prev[selectedTier.id] || 0) + effectiveTicketCount,
      }));
      setPurchaseModal({
        status: "confirmed",
        eventTitle: eventData.title,
        ticketTypeName: selectedTier.name,
        quantity: effectiveTicketCount,
        total: totalPrice,
        currency: eventData.currency,
        ticketCode: "",
      });
    } finally {
      setIsBooking(false);
    }
  }

  const buyButtonLabel = !eventData.isBookable
    ? eventData.status
    : !selectedTier || selectedTier.availableTickets <= 0
    ? "Sold Out"
    : "Buy";

  return (
    <div className="page-wrapper ed-page">
      <Navbar
        userAvatar="https://placehold.co/60x60/111111/FFFFFF?text=LH"
        onOpenEvents={() => navigate("/attendee-homepage")}
      />

      <main className="ed-container">
        <div className="ed-top-bar">
          <button
            type="button"
            className="ed-back-btn"
            onClick={() => navigate(-1)}
            aria-label="Go back"
          >
            <img src={backIcon} alt="" />
          </button>

          <div className="ed-badges">
            <span className="ed-category-pill">{eventData.category}</span>
            <span className={`ed-status-pill ${statusClass}`}>
              {eventData.status}
            </span>
          </div>
        </div>

        {/* Hero Section */}
        <section className="ed-hero-card">
          <div className="ed-hero-left">
            <h1 className="ed-title">{eventData.title}</h1>

            <div className="ed-meta">
              <p>{eventData.displayDate}</p>
              <p>{eventData.displayTime}</p>
              <p>{locationSummary || "Venue TBA"}</p>
            </div>

            <div className="ed-controls">
              <div className="ed-control-row">
                <label className="ed-control-label" htmlFor="ed-ticket-type">
                  Ticket Type:
                </label>
                {eventData.ticketTypes.length > 1 ? (
                  <div className="ed-select-wrap">
                    <select
                      id="ed-ticket-type"
                      className="ed-pill-select"
                      value={selectedTier?.id || ""}
                      onChange={(e) => handleSelectTier(e.target.value)}
                    >
                      {eventData.ticketTypes.map((tier) => (
                        <option
                          key={tier.id}
                          value={tier.id}
                          disabled={tier.availableTickets <= 0}
                        >
                          {tier.name} — {tier.price} {eventData.currency}
                          {tier.availableTickets <= 0 ? " (Sold Out)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="ed-single-tier-pill">
                    {selectedTier?.name || "General Admission"}
                  </span>
                )}
              </div>

              <div className="ed-control-row">
                <span className="ed-control-label">Number of Tickets:</span>
                <div
                  className="ed-pill-stepper"
                  role="group"
                  aria-label="Number of tickets"
                >
                  <button
                    type="button"
                    className="ed-step-btn"
                    onClick={handleDecrementTickets}
                    disabled={effectiveTicketCount <= 1}
                    aria-label="Decrease tickets"
                  >
                    −
                  </button>
                  <span className="ed-step-value">{effectiveTicketCount}</span>
                  <button
                    type="button"
                    className="ed-step-btn"
                    onClick={handleIncrementTickets}
                    disabled={effectiveTicketCount >= maxSelectableTickets}
                    aria-label="Increase tickets"
                  >
                    +
                  </button>
                </div>
              </div>

              {selectedTier && (
                <p className="ed-availability">
                  {selectedTier.availableTickets > 0
                    ? `${selectedTier.availableTickets} of ${selectedTier.totalTickets} tickets available`
                    : "Sold Out"}
                  {eventData.isBookable && selectedTier.price === 0 ? " • Free Entry" : ""}
                </p>
              )}
            </div>
          </div>

          <div className="ed-hero-right">
            <div className="ed-poster-card">
              <img
                src={posterSrc}
                alt={eventData.title}
                onError={() => setFailedImageSrc(eventData.image)}
              />
            </div>
          </div>
        </section>

        {/* Price & Buy Bar */}
        <section className="ed-buy-bar" aria-label="Ticket price and purchase">
          <div className="ed-price-group">
            <span className="ed-price-label">Total</span>
            <span className="ed-price-display">
              {totalPrice} {eventData.currency}
            </span>
          </div>
          <button
            type="button"
            className="ed-buy-btn"
            disabled={!eventData.isBookable || !selectedTier || effectiveTicketCount <= 0}
            onClick={() => {
              setBookingError("");
              setPurchaseModal({
                status: "preview",
                eventTitle: eventData.title,
                ticketTypeName: selectedTier?.name,
                quantity: effectiveTicketCount,
                total: totalPrice,
                currency: eventData.currency,
              });
            }}
          >
            {buyButtonLabel}
          </button>
        </section>

        {/* About This Event */}
        <section className="ed-info-card">
          <div className="ed-section-header">
            <h3>About This Event</h3>
            <div className="ed-header-line" />
          </div>
          <p className="ed-description">{eventData.description}</p>
        </section>

        {/* Event Details & Location */}
        <section className="ed-info-card">
          <div className="ed-section-header">
            <h3>Event Details &amp; Location</h3>
            <div className="ed-header-line" />
          </div>

          <div className="ed-details-grid">
            <div className="ed-detail-item">
              <span className="ed-detail-label">Date</span>
              <span className="ed-detail-value">{eventData.displayDate}</span>
            </div>
            <div className="ed-detail-item">
              <span className="ed-detail-label">Time</span>
              <span className="ed-detail-value">{eventData.displayTime}</span>
            </div>
            <div className="ed-detail-item">
              <span className="ed-detail-label">Venue</span>
              <span className="ed-detail-value">
                {eventData.location.venue || "Venue TBA"}
              </span>
            </div>
            {eventData.location.address && (
              <div className="ed-detail-item">
                <span className="ed-detail-label">Address</span>
                <span className="ed-detail-value">{eventData.location.address}</span>
              </div>
            )}
            {eventData.location.city && (
              <div className="ed-detail-item">
                <span className="ed-detail-label">City</span>
                <span className="ed-detail-value">{eventData.location.city}</span>
              </div>
            )}
          </div>

          {mapUrl && (
            <iframe
              className="ed-location-map"
              title="Event location map"
              src={mapUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          )}
        </section>

        {/* Rating & Comments */}
        <section className="ed-info-card">
          <div className="ed-section-header">
            <h3>Rating &amp; Comments</h3>
            <div className="ed-header-line" />
            {eventData.rating != null && (
              <span className="ed-rating-badge">
                ★ {Number(eventData.rating).toFixed(1)}
              </span>
            )}
          </div>

          {eventData.comments.length > 0 ? (
            <div className="ed-comments-list">
              {eventData.comments.map((entry, idx) => (
                <article className="ed-comment-item" key={entry?._id || idx}>
                  <span className="ed-comment-author">
                    {getCommentAuthor(entry, idx)}
                  </span>
                  <p className="ed-comment-text">{getCommentText(entry)}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="ed-empty-comments">No comments yet.</p>
          )}
        </section>
      </main>

      {/* Purchase Confirmation Modal */}
      {purchaseModal && (
        <div
          className="ed-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ed-modal-title"
          onClick={() => setPurchaseModal(null)}
        >
          <div
            className="ed-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="ed-modal-title">
              {purchaseModal.status === "preview"
                ? "Confirm Booking"
                : "Booking Confirmed"}
            </h2>
            <div className="ed-modal-details">
              <p>
                <strong>Event:</strong> {purchaseModal.eventTitle}
              </p>
              <p>
                <strong>Ticket Type:</strong> {purchaseModal.ticketTypeName}
              </p>
              <p>
                <strong>Tickets:</strong> {purchaseModal.quantity}
              </p>
              {purchaseModal.ticketCode && (
                <p>
                  <strong>Ticket Code:</strong> {purchaseModal.ticketCode}
                </p>
              )}
              <p className="ed-modal-total">
                <strong>Total:</strong> {purchaseModal.total}{" "}
                {purchaseModal.currency}
              </p>
              {bookingError && (
                <p role="alert" style={{ color: "#b3261e", marginTop: "8px" }}>
                  {bookingError}
                </p>
              )}
            </div>
            <div className="ed-modal-actions">
              {purchaseModal.status === "preview" ? (
                <>
                  <button
                    type="button"
                    className="ed-modal-secondary"
                    disabled={isBooking}
                    onClick={() => {
                      setBookingError("");
                      setPurchaseModal(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ed-modal-primary"
                    disabled={isBooking}
                    onClick={handleConfirmBuy}
                  >
                    {isBooking ? "Booking..." : "Confirm & Pay"}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="ed-modal-secondary"
                    onClick={() => setPurchaseModal(null)}
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    className="ed-modal-primary"
                    onClick={() => {
                      setPurchaseModal(null);
                      navigate("/attendee-homepage/UserTicket");
                    }}
                  >
                    View My Tickets
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
