import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import "../shared/global.css";
import "./EventDetails.css";
import defaultEventPoster from "./event-poster.jpg";

/**
 * Expected event / seating shape produced by Create Event (organizer-app):
 * {
 *   id: string,
 *   title: string,
 *   category: string,          // e.g. "SPORTS", "CONCERT", "STANDUP"
 *   venue: string,
 *   date: string,
 *   image?: string,
 *   currency?: string,         // default "EGP"
 *   layoutType?: "stadium" | "theater" | "general",
 *   maxSeatsPerBooking?: number,
 *   seatingCategories: [       // also accepts categories | tiers | ticketTiers
 *     {
 *       id: string,            // e.g. "A"
 *       code?: string,         // dropdown label e.g. "A"
 *       name: string,          // legend label e.g. "Category 1"
 *       price: number,         // price per seat
 *       totalSeats: number,    // capacity configured in Create Event
 *       bookedSeats?: number,
 *       availableSeats?: number,
 *       color?: string,
 *       sections?: (string | number)[], // optional explicit stadium sections
 *     }
 *   ]
 * }
 */

const DEFAULT_TIER_COLORS = ["#b5383c", "#d9ad73", "#6897e8", "#6ca85b", "#89228A", "#DE178B"];
const UNAVAILABLE_SECTION_COLOR = "#8f9499";

const DEFAULT_STADIUM_EVENT = {
  id: "al-ahly-vs-zamalek-2026",
  title: "Al Ahly vs. Zamalek FC",
  category: "SPORTS",
  venue: "Cairo Intl. Stadium",
  date: "11 July 2026",
  image: defaultEventPoster,
  currency: "EGP",
  layoutType: "stadium",
  maxSeatsPerBooking: 10,
  seatingCategories: [
    {
      id: "A",
      code: "A",
      name: "Category 1",
      price: 100,
      totalSeats: 240,
      bookedSeats: 40,
      color: "#b5383c",
    },
    {
      id: "B",
      code: "B",
      name: "Category 2",
      price: 75,
      totalSeats: 320,
      bookedSeats: 70,
      color: "#d9ad73",
    },
    {
      id: "C",
      code: "C",
      name: "Category 3",
      price: 50,
      totalSeats: 160,
      bookedSeats: 25,
      color: "#6897e8",
    },
    {
      id: "D",
      code: "D",
      name: "Category 4",
      price: 35,
      totalSeats: 120,
      bookedSeats: 15,
      color: "#6ca85b",
    },
  ],
};

// Default mapping of stadium section numbers to tier index (0..3) or -1 (unavailable grey)
const DEFAULT_SECTION_TIER_INDEX = {
  // Top inner (134..124) -> Category 1 (index 0)
  134: 0, 133: 0, 132: 0, 131: 0, 130: 0, 129: 0, 128: 0, 127: 0, 126: 0, 125: 0, 124: 0,
  // Right inner (122..114) -> Category 2 (1) & 118 -> Category 3 (2)
  122: 1, 121: 1, 120: 1, 119: 1, 118: 2, 117: 1, 116: 1, 115: 1, 114: 1,
  // Bottom inner (112..109 Red, 108..106 Grey, 105..101 Red)
  112: 0, 111: 0, 110: 0, 109: 0, 108: -1, 107: -1, 106: -1, 105: 0, 104: 0, 103: 0, 101: 0,
  // Left inner (144..136) -> Category 2 (1) & 140 -> Category 3 (2)
  144: 1, 143: 1, 142: 1, 141: 1, 140: 2, 139: 1, 138: 1, 137: 1, 136: 1,

  // Top outer (534..524) -> Category 1 (index 0)
  534: 0, 533: 0, 532: 0, 531: 0, 530: 0, 529: 0, 528: 0, 527: 0, 526: 0, 525: 0, 524: 0,
  // Right outer (523..513) -> Cat 2 (1), 519/517 Cat 3 (2), 518 Cat 4 (3)
  523: 1, 522: 1, 521: 1, 520: 1, 519: 2, 518: 3, 517: 2, 516: 1, 515: 1, 514: 1, 513: 1,
  // Bottom outer (512 Red, 511..503 Grey, 502 Red, 501 Tan)
  512: 0, 511: -1, 510: -1, 509: -1, 508: -1, 507: -1, 506: -1, 505: -1, 504: -1, 503: -1, 502: 0, 501: 1,
  // Left outer (544..535) -> Cat 2 (1), 541/539 Cat 3 (2), 540 Cat 4 (3)
  544: 1, 543: 1, 542: 1, 541: 2, 540: 3, 539: 2, 538: 1, 537: 1, 536: 1, 535: 1,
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
          const match = parsed.find((item) => String(item.id) === String(eventId));
          if (match) return match;
        }
        if (!eventId) {
          return parsed[parsed.length - 1];
        }
      }
    }

    const singleKeys = ["tickety_selected_event", "selectedEvent", "latestCreatedEvent"];
    for (const key of singleKeys) {
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (!eventId || String(parsed.id) === String(eventId)) {
          return parsed;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeCategories(rawEvent) {
  const rawList =
    rawEvent.seatingCategories ||
    rawEvent.categories ||
    rawEvent.tiers ||
    rawEvent.ticketTiers ||
    rawEvent.tickets;

  if (Array.isArray(rawList) && rawList.length > 0) {
    return rawList.map((tier, index) => {
      const totalSeats = Math.max(
        0,
        Number(tier.totalSeats ?? tier.capacity ?? tier.seats ?? tier.quantity ?? 0)
      );
      const bookedSeats = Math.max(0, Number(tier.bookedSeats ?? tier.soldSeats ?? 0));
      const availableSeats =
        tier.availableSeats != null
          ? Math.max(0, Number(tier.availableSeats))
          : Math.max(0, totalSeats - bookedSeats);
      const fallbackCode = String.fromCharCode(65 + index);
      const name = String(tier.name || tier.label || `Category ${index + 1}`);
      const dropdownLabel = String(tier.code || tier.shortLabel || tier.id || fallbackCode);

      return {
        id: String(tier.id ?? tier.code ?? `${fallbackCode}-${index}`),
        dropdownLabel,
        name,
        price: Math.max(0, Number(tier.price ?? 0)),
        totalSeats,
        bookedSeats,
        availableSeats,
        color: tier.color || DEFAULT_TIER_COLORS[index % DEFAULT_TIER_COLORS.length],
        sections: Array.isArray(tier.sections) ? tier.sections.map(String) : null,
      };
    });
  }

  // Single-tier fallback when Create Event supplies flat capacity & price
  const totalSeats = Math.max(
    0,
    Number(rawEvent.totalSeats ?? rawEvent.capacity ?? rawEvent.seats ?? 100)
  );
  const bookedSeats = Math.max(0, Number(rawEvent.bookedSeats ?? 0));
  const availableSeats =
    rawEvent.availableSeats != null
      ? Math.max(0, Number(rawEvent.availableSeats))
      : Math.max(0, totalSeats - bookedSeats);

  return [
    {
      id: "GA",
      dropdownLabel: "General",
      name: "General Admission",
      price: Math.max(0, Number(rawEvent.price ?? rawEvent.ticketPrice ?? 150)),
      totalSeats,
      bookedSeats,
      availableSeats,
      color: DEFAULT_TIER_COLORS[0],
      sections: null,
    },
  ];
}

function normalizeEventData(rawEvent) {
  const source = rawEvent || DEFAULT_STADIUM_EVENT;
  const categories = normalizeCategories(source);
  const hasExplicitTiers = Boolean(
    source.seatingCategories ||
      source.categories ||
      source.tiers ||
      source.ticketTiers ||
      source.tickets
  );

  let layoutType = String(
    source.layoutType ||
      source.seatingType ||
      source.venueType ||
      (hasExplicitTiers ? "stadium" : "general")
  ).toLowerCase();

  if (!["stadium", "theater", "hall", "general", "open", "standing"].includes(layoutType)) {
    layoutType = "stadium";
  }
  if (layoutType === "hall") layoutType = "theater";
  if (layoutType === "open" || layoutType === "standing") layoutType = "general";

  return {
    id: source.id || "event-details",
    title: source.title || source.name || "Untitled Event",
    category: String(source.category || source.eventType || source.type || "EVENT").toUpperCase(),
    venue: source.venue || source.location || "Venue TBA",
    date: source.date || "Date TBA",
    image: source.image || source.poster || source.posterUrl || defaultEventPoster,
    currency: source.currency || "EGP",
    layoutType,
    maxSeatsPerBooking: Math.max(1, Number(source.maxSeatsPerBooking ?? source.maxTickets ?? 10)),
    categories,
  };
}

// --- Stadium SVG Geometry Helpers ---
const STADIUM_CX = 300;
const STADIUM_CY = 215;
const STADIUM_HX = 94;
const STADIUM_HY = 50;

/**
 * Evaluates a point (x, y) on a rounded rectangle of half-flats (HX, HY) and corner radius r
 * parameterized by normalized perimeter u in [0, 1), starting at top-center (u = 0) clockwise.
 */
function pointOnRoundedRect(uRaw, r) {
  const u = ((uRaw % 1) + 1) % 1;
  const topLen = 2 * STADIUM_HX;
  const rightLen = 2 * STADIUM_HY;
  const arcLen = 0.5 * Math.PI * r;
  const totalLen = 2 * topLen + 2 * rightLen + 4 * arcLen;

  // Start at top-center (x = CX, y = CY - HY - r) moving clockwise
  let d = u * totalLen;

  // 1. Top-right half-flat: length = HX
  if (d <= STADIUM_HX) {
    return { x: STADIUM_CX + d, y: STADIUM_CY - STADIUM_HY - r };
  }
  d -= STADIUM_HX;

  // 2. Top-right corner arc: angle -PI/2 -> 0
  if (d <= arcLen) {
    const a = -Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
    return {
      x: STADIUM_CX + STADIUM_HX + r * Math.cos(a),
      y: STADIUM_CY - STADIUM_HY + r * Math.sin(a),
    };
  }
  d -= arcLen;

  // 3. Right straight: length = 2 * HY
  if (d <= rightLen) {
    return { x: STADIUM_CX + STADIUM_HX + r, y: STADIUM_CY - STADIUM_HY + d };
  }
  d -= rightLen;

  // 4. Bottom-right corner arc: angle 0 -> PI/2
  if (d <= arcLen) {
    const a = (d / arcLen) * (Math.PI / 2);
    return {
      x: STADIUM_CX + STADIUM_HX + r * Math.cos(a),
      y: STADIUM_CY + STADIUM_HY + r * Math.sin(a),
    };
  }
  d -= arcLen;

  // 5. Bottom straight: length = 2 * HX
  if (d <= topLen) {
    return { x: STADIUM_CX + STADIUM_HX - d, y: STADIUM_CY + STADIUM_HY + r };
  }
  d -= topLen;

  // 6. Bottom-left corner arc: angle PI/2 -> PI
  if (d <= arcLen) {
    const a = Math.PI / 2 + (d / arcLen) * (Math.PI / 2);
    return {
      x: STADIUM_CX - STADIUM_HX + r * Math.cos(a),
      y: STADIUM_CY + STADIUM_HY + r * Math.sin(a),
    };
  }
  d -= arcLen;

  // 7. Left straight: length = 2 * HY
  if (d <= rightLen) {
    return { x: STADIUM_CX - STADIUM_HX - r, y: STADIUM_CY + STADIUM_HY - d };
  }
  d -= rightLen;

  // 8. Top-left corner arc: angle PI -> 3*PI/2
  if (d <= arcLen) {
    const a = Math.PI + (d / arcLen) * (Math.PI / 2);
    return {
      x: STADIUM_CX - STADIUM_HX + r * Math.cos(a),
      y: STADIUM_CY - STADIUM_HY + r * Math.sin(a),
    };
  }
  d -= arcLen;

  // 9. Top-left half-flat: length = HX
  return { x: STADIUM_CX - STADIUM_HX + d, y: STADIUM_CY - STADIUM_HY - r };
}

function buildWedgePath(u0, u1, rIn, rOut) {
  const steps = 8;
  const outerPts = [];
  const innerPts = [];

  for (let i = 0; i <= steps; i++) {
    const t = u0 + ((u1 - u0) * i) / steps;
    outerPts.push(pointOnRoundedRect(t, rOut));
    innerPts.push(pointOnRoundedRect(t, rIn));
  }

  const move = `M ${outerPts[0].x.toFixed(2)} ${outerPts[0].y.toFixed(2)}`;
  const outerLines = outerPts
    .slice(1)
    .map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(" ");
  const innerLines = [...innerPts]
    .reverse()
    .map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(" ");

  return `${move} ${outerLines} ${innerLines} Z`;
}

function buildSectionGroup(ids, uStart, uEnd, rIn, rOut) {
  const step = (uEnd - uStart) / ids.length;
  const gap = 0.0007;
  return ids.map((id, idx) => {
    const u0 = uStart + idx * step + gap;
    const u1 = uStart + (idx + 1) * step - gap;
    const mid = pointOnRoundedRect((u0 + u1) / 2, (rIn + rOut) / 2);
    return {
      id,
      d: buildWedgePath(u0, u1, rIn, rOut),
      labelX: mid.x,
      labelY: mid.y,
    };
  });
}

const STADIUM_SECTIONS = [
  // Inner bowl (rIn = 34, rOut = 88)
  ...buildSectionGroup([134, 133, 132, 131, 130, 129, 128, 127, 126, 125, 124], -0.145, 0.145, 34, 88),
  ...buildSectionGroup([122, 121, 120, 119, 118, 117, 116, 115, 114], 0.15, 0.35, 34, 88),
  ...buildSectionGroup([112, 111, 110, 109, 108, 107, 106, 105, 104, 103, 101], 0.355, 0.645, 34, 88),
  ...buildSectionGroup([144, 143, 142, 141, 140, 139, 138, 137, 136], 0.65, 0.844, 34, 88),

  // Outer bowl (rIn = 97, rOut = 139)
  ...buildSectionGroup([534, 533, 532, 531, 530, 529, 528, 527, 526, 525, 524], -0.145, 0.145, 97, 139),
  ...buildSectionGroup([523, 522, 521, 520, 519, 518, 517, 516, 515, 514, 513], 0.15, 0.35, 97, 139),
  ...buildSectionGroup([512, 511, 510, 509, 508, 507, 506, 505, 504, 503, 502, 501], 0.355, 0.645, 97, 139),
  ...buildSectionGroup([544, 543, 542, 541, 540, 539, 538, 537, 536, 535], 0.65, 0.85, 97, 139),
];

function resolveSectionCategory(sectionId, categories) {
  // 1. Explicit section assignments from Create Event take priority
  const explicitMatch = categories.find(
    (cat) => cat.sections && cat.sections.includes(String(sectionId))
  );
  if (explicitMatch) {
    return explicitMatch;
  }

  // 2. Otherwise map using standard stadium zone indices
  const tierIndex = DEFAULT_SECTION_TIER_INDEX[sectionId] ?? -1;
  if (tierIndex < 0 || tierIndex >= categories.length) {
    return null;
  }
  return categories[tierIndex];
}

function TicketyNavbar({ onNavigate }) {
  return (
    <header className="ed-navbar">
      <button
        type="button"
        className="ed-brand-btn"
        onClick={() => onNavigate("/attendee-homepage")}
        aria-label="Tickety Home"
      >
        <svg className="ed-brand-logo" viewBox="0 0 36 42" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="ticketyGrad" x1="0" y1="0" x2="36" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DE178B" />
              <stop offset="55%" stopColor="#B61C8C" />
              <stop offset="100%" stopColor="#7B2189" />
            </linearGradient>
          </defs>
          <path
            d="M11 3C11 1.343 12.343 0 14 0H18C19.657 0 21 1.343 21 3V10H29C31.209 10 33 11.791 33 14V16.5C30.8 16.5 29 18.3 29 20.5C29 22.7 30.8 24.5 33 24.5V27C33 29.209 31.209 31 29 31H21V31.5C21 33.709 22.791 35 25 35H27C28.657 35 30 36.343 30 38V39C30 40.657 28.657 42 27 42H22C15.925 42 11 37.075 11 31V24.5C8.8 24.5 7 22.7 7 20.5C7 18.3 8.8 16.5 11 16.5V3Z"
            fill="url(#ticketyGrad)"
          />
        </svg>
        <span className="ed-brand-name">Tickety</span>
      </button>

      <div className="ed-nav-right">
        <nav className="ed-nav-pill" aria-label="Main navigation">
          <button
            type="button"
            className="ed-nav-item active"
            onClick={() => onNavigate("/attendee-homepage")}
          >
            <span className="ed-nav-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 10.5L12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-5h4v5h4a1 1 0 0 0 1-1V9.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>Home</span>
          </button>

          <button
            type="button"
            className="ed-nav-item"
            onClick={() => onNavigate("/events")}
          >
            <span className="ed-nav-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path d="M5 19l4-10 10 4-10 6z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M14 5l1 2M19 8l-2 1M17 4l1 2" strokeLinecap="round" />
              </svg>
            </span>
            <span>Events</span>
          </button>

          <button
            type="button"
            className="ed-nav-item"
            onClick={() => onNavigate("/my-tickets")}
          >
            <span className="ed-nav-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <path
                  d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M9 10h6M9 14h4" strokeLinecap="round" />
              </svg>
            </span>
            <span>My Tickets</span>
          </button>
        </nav>

        <button
          type="button"
          className="ed-search-btn"
          onClick={() => onNavigate("/events")}
          aria-label="Search events"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </header>
  );
}

function StadiumMap({ categories, selectedCategoryId, onSelectCategory }) {
  const [hoveredSection, setHoveredSection] = useState(null);

  return (
    <div className="ed-stadium-wrap">
      {hoveredSection && (
        <div className="ed-map-tooltip" role="status">
          <strong>Section {hoveredSection.id}</strong>
          <span>
            {hoveredSection.category
              ? `${hoveredSection.category.name} • ${
                  hoveredSection.category.availableSeats > 0
                    ? `${hoveredSection.category.availableSeats} seats left`
                    : "Sold Out"
                }`
              : "Unavailable"}
          </span>
        </div>
      )}

      <svg
        className="ed-stadium-svg"
        viewBox="55 15 490 400"
        role="img"
        aria-label="Interactive stadium seating layout"
      >
        {/* Inner track ring around pitch & concourse walkway ring between bowls */}
        <rect
          x={STADIUM_CX - STADIUM_HX - 97}
          y={STADIUM_CY - STADIUM_HY - 97}
          width={2 * (STADIUM_HX + 97)}
          height={2 * (STADIUM_HY + 97)}
          rx={97}
          fill="#adb1b6"
        />
        <rect
          x={STADIUM_CX - STADIUM_HX - 89}
          y={STADIUM_CY - STADIUM_HY - 89}
          width={2 * (STADIUM_HX + 89)}
          height={2 * (STADIUM_HY + 89)}
          rx={89}
          fill="#ffffff"
        />
        <rect
          x={STADIUM_CX - STADIUM_HX - 32}
          y={STADIUM_CY - STADIUM_HY - 32}
          width={2 * (STADIUM_HX + 32)}
          height={2 * (STADIUM_HY + 32)}
          rx={32}
          fill="#adb1b6"
        />
        <rect
          x={STADIUM_CX - STADIUM_HX - 24}
          y={STADIUM_CY - STADIUM_HY - 24}
          width={2 * (STADIUM_HX + 24)}
          height={2 * (STADIUM_HY + 24)}
          rx={24}
          fill="#ffffff"
        />

        {/* Seating blocks */}
        {STADIUM_SECTIONS.map((sec) => {
          const cat = resolveSectionCategory(sec.id, categories);
          const isAvailable = Boolean(cat && cat.availableSeats > 0);
          const isSelected = Boolean(cat && cat.id === selectedCategoryId);
          const fill = isAvailable ? cat.color : UNAVAILABLE_SECTION_COLOR;
          const opacity =
            !isAvailable
              ? 0.85
              : !selectedCategoryId || isSelected
              ? 1
              : 0.45;

          return (
            <g
              key={sec.id}
              className={`ed-section-wedge ${isAvailable ? "clickable" : "disabled"} ${
                isSelected ? "selected" : ""
              }`}
              onClick={() => {
                if (isAvailable) onSelectCategory(cat.id);
              }}
              onMouseEnter={() => setHoveredSection({ id: sec.id, category: cat })}
              onMouseLeave={() => setHoveredSection(null)}
            >
              <path
                d={sec.d}
                fill={fill}
                fillOpacity={opacity}
                stroke={isSelected && isAvailable ? "#111111" : "#ffffff"}
                strokeWidth={isSelected && isAvailable ? 1.4 : 1}
              />
              <text
                x={sec.labelX}
                y={sec.labelY}
                textAnchor="middle"
                dominantBaseline="central"
                className="ed-section-label"
                opacity={isSelected || !isAvailable ? 1 : 0.85}
              >
                {sec.id}
              </text>
            </g>
          );
        })}

        {/* Football Pitch */}
        <defs>
          <clipPath id="pitchClip">
            <rect x="188" y="148" width="224" height="134" rx="12" />
          </clipPath>
        </defs>

        <rect x="184" y="144" width="232" height="142" rx="14" fill="#356f2a" />
        <g clipPath="url(#pitchClip)">
          {Array.from({ length: 12 }).map((_, idx) => (
            <rect
              key={idx}
              x={188 + idx * (224 / 12)}
              y="148"
              width={224 / 12 + 0.5}
              height="134"
              fill={idx % 2 === 0 ? "#478b3b" : "#3a7830"}
            />
          ))}
        </g>

        {/* Pitch white lines */}
        <g stroke="rgba(255,255,255,0.75)" strokeWidth="1.4" fill="none">
          <rect x="195" y="155" width="210" height="120" rx="2" />
          <line x1="300" y1="155" x2="300" y2="275" />
          <circle cx="300" cy="215" r="21" />
          {/* Left penalty area */}
          <rect x="195" y="183" width="32" height="64" />
          <rect x="195" y="198" width="12" height="34" />
          <path d="M 227 199 A 18 18 0 0 1 227 231" />
          {/* Right penalty area */}
          <rect x="373" y="183" width="32" height="64" />
          <rect x="393" y="198" width="12" height="34" />
          <path d="M 373 199 A 18 18 0 0 0 373 231" />
        </g>

        {/* Center Tickety pitch emblem */}
        <circle cx="300" cy="215" r="14" fill="#ffffff" stroke="#3a7830" strokeWidth="1.5" />
        <path
          d="M294 210.5C294 209.67 294.67 209 295.5 209H304.5C305.33 209 306 209.67 306 210.5V212.5C304.9 212.5 304 213.4 304 214.5C304 215.6 304.9 216.5 306 216.5V218.5C306 219.33 305.33 220 304.5 220H295.5C294.67 220 294 219.33 294 218.5V216.5C295.1 216.5 296 215.6 296 214.5C296 213.4 295.1 212.5 294 212.5V210.5Z"
          fill="#478b3b"
        />
      </svg>
    </div>
  );
}

function TheaterLayout({ categories, selectedCategoryId, onSelectCategory, currency }) {
  return (
    <div className="ed-alt-layout">
      <div className="ed-stage-bar">STAGE / FRONT</div>
      <div className="ed-theater-tiers">
        {categories.map((cat) => {
          const isSelected = cat.id === selectedCategoryId;
          const soldOut = cat.availableSeats <= 0;
          return (
            <button
              key={cat.id}
              type="button"
              disabled={soldOut}
              className={`ed-theater-row ${isSelected ? "selected" : ""}`}
              style={{
                borderColor: soldOut ? "#ccc" : cat.color,
                backgroundColor: soldOut ? "#f3f4f6" : `${cat.color}20`,
              }}
              onClick={() => onSelectCategory(cat.id)}
            >
              <span className="ed-tier-dot" style={{ backgroundColor: soldOut ? "#9ca3af" : cat.color }} />
              <span className="ed-tier-name">{cat.name}</span>
              <span className="ed-tier-meta">
                {cat.price} {currency} • {soldOut ? "Sold Out" : `${cat.availableSeats} / ${cat.totalSeats} seats`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function GeneralSeatingLayout({ categories, selectedCategoryId, onSelectCategory, currency }) {
  return (
    <div className="ed-alt-layout">
      <div className="ed-general-grid">
        {categories.map((cat) => {
          const isSelected = cat.id === selectedCategoryId;
          const soldOut = cat.availableSeats <= 0;
          const fillPct = cat.totalSeats > 0 ? Math.round((cat.availableSeats / cat.totalSeats) * 100) : 0;
          return (
            <button
              key={cat.id}
              type="button"
              disabled={soldOut}
              className={`ed-general-card ${isSelected ? "selected" : ""}`}
              onClick={() => onSelectCategory(cat.id)}
            >
              <div className="ed-general-card-top">
                <span className="ed-tier-dot" style={{ backgroundColor: soldOut ? "#9ca3af" : cat.color }} />
                <strong>{cat.name}</strong>
                <span className="ed-general-price">
                  {cat.price} {currency}
                </span>
              </div>
              <div className="ed-capacity-bar">
                <div
                  className="ed-capacity-fill"
                  style={{ width: `${fillPct}%`, backgroundColor: soldOut ? "#9ca3af" : cat.color }}
                />
              </div>
              <span className="ed-general-left">
                {soldOut ? "Sold Out" : `${cat.availableSeats} of ${cat.totalSeats} seats available`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function EventDetails({ event: eventProp }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { id: routeEventId } = useParams();

  const [storedOverride, setStoredOverride] = useState(null);
  const [bookedDeltaByCat, setBookedDeltaByCat] = useState({});
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [seatCount, setSeatCount] = useState(2);
  const [purchaseModal, setPurchaseModal] = useState(null);

  // Listen for updates from Create Event if saved into localStorage
  useEffect(() => {
    if (eventProp || location.state?.event) return undefined;
    function handleStorageChange() {
      const updated = readStoredEvent(routeEventId);
      if (updated) {
        setStoredOverride(updated);
        setBookedDeltaByCat({});
      }
    }
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [eventProp, location.state, routeEventId]);

  const eventData = useMemo(() => {
    const raw =
      eventProp ||
      location.state?.event ||
      storedOverride ||
      readStoredEvent(routeEventId) ||
      DEFAULT_STADIUM_EVENT;
    const normalized = normalizeEventData(raw);
    return {
      ...normalized,
      categories: normalized.categories.map((cat) => {
        const extraBooked = bookedDeltaByCat[cat.id] || 0;
        return {
          ...cat,
          bookedSeats: cat.bookedSeats + extraBooked,
          availableSeats: Math.max(0, cat.availableSeats - extraBooked),
        };
      }),
    };
  }, [eventProp, location.state, storedOverride, routeEventId, bookedDeltaByCat]);

  const firstAvailableCategory = useMemo(() => {
    return (
      eventData.categories.find((cat) => cat.availableSeats > 0) ||
      eventData.categories[0] ||
      null
    );
  }, [eventData.categories]);

  const selectedCategory = useMemo(() => {
    return (
      eventData.categories.find((cat) => cat.id === selectedCategoryId) ||
      firstAvailableCategory
    );
  }, [eventData.categories, firstAvailableCategory, selectedCategoryId]);

  const maxSelectableSeats = useMemo(() => {
    if (!selectedCategory || selectedCategory.availableSeats <= 0) return 0;
    return Math.min(selectedCategory.availableSeats, eventData.maxSeatsPerBooking);
  }, [selectedCategory, eventData.maxSeatsPerBooking]);

  const effectiveSeatCount =
    maxSelectableSeats === 0
      ? 0
      : Math.min(Math.max(1, seatCount), maxSelectableSeats);

  const totalPrice = selectedCategory ? effectiveSeatCount * selectedCategory.price : 0;

  function handleIncrementSeats() {
    if (maxSelectableSeats === 0) return;
    setSeatCount(Math.min(maxSelectableSeats, effectiveSeatCount + 1));
  }

  function handleDecrementSeats() {
    if (maxSelectableSeats === 0) return;
    setSeatCount(Math.max(1, effectiveSeatCount - 1));
  }

  function handleSelectCategory(catId) {
    setSelectedCategoryId(catId);
    const target = eventData.categories.find((c) => c.id === catId);
    if (target && target.availableSeats > 0 && effectiveSeatCount === 0) {
      setSeatCount(Math.min(2, target.availableSeats, eventData.maxSeatsPerBooking));
    }
  }

  function handleConfirmBuy() {
    if (!selectedCategory || effectiveSeatCount <= 0 || selectedCategory.availableSeats < effectiveSeatCount) {
      return;
    }

    setBookedDeltaByCat((prev) => ({
      ...prev,
      [selectedCategory.id]: (prev[selectedCategory.id] || 0) + effectiveSeatCount,
    }));

    setPurchaseModal({
      status: "confirmed",
      eventTitle: eventData.title,
      categoryName: selectedCategory.name,
      seats: effectiveSeatCount,
      total: totalPrice,
      currency: eventData.currency,
    });
  }

  return (
    <div className="page-wrapper ed-page">
      <TicketyNavbar onNavigate={(path) => navigate(path)} />

      <main className="ed-container">
        <button
          type="button"
          className="ed-back-btn"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M19 12H6" strokeLinecap="round" />
            <path d="M11 7l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <section className="ed-hero">
          <div className="ed-hero-left">
            <h1 className="ed-title">{eventData.title}</h1>

            <div className="ed-meta">
              <p className="ed-meta-cat">{eventData.category}</p>
              <p>{eventData.venue}</p>
              <p>{eventData.date}</p>
            </div>

            <div className="ed-controls">
              <div className="ed-control-row">
                <span className="ed-control-label">Number of Seats:</span>
                <div className="ed-pill-stepper" role="group" aria-label="Number of seats">
                  <button
                    type="button"
                    className="ed-step-btn"
                    onClick={handleIncrementSeats}
                    disabled={effectiveSeatCount >= maxSelectableSeats}
                    aria-label="Increase seats"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 10l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <span className="ed-step-value">{effectiveSeatCount}</span>
                  <button
                    type="button"
                    className="ed-step-btn"
                    onClick={handleDecrementSeats}
                    disabled={effectiveSeatCount <= 1}
                    aria-label="Decrease seats"
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="ed-control-row">
                <label className="ed-control-label" htmlFor="ed-category-select">
                  Category:
                </label>
                <div className="ed-select-wrap">
                  <select
                    id="ed-category-select"
                    className="ed-pill-select"
                    value={selectedCategory?.id || ""}
                    onChange={(e) => handleSelectCategory(e.target.value)}
                  >
                    {eventData.categories.map((cat) => (
                      <option key={cat.id} value={cat.id} disabled={cat.availableSeats <= 0}>
                        {cat.dropdownLabel}
                        {cat.availableSeats <= 0 ? " (Sold Out)" : ""}
                      </option>
                    ))}
                  </select>
                  <svg className="ed-select-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {selectedCategory && (
                <p className="ed-seat-availability">
                  {selectedCategory.availableSeats > 0
                    ? `${selectedCategory.name}: ${selectedCategory.availableSeats} of ${selectedCategory.totalSeats} seats left`
                    : `${selectedCategory.name}: Sold Out`}
                </p>
              )}
            </div>

            <div className="ed-layout-heading">
              {eventData.layoutType === "stadium"
                ? "Stadium Layout:"
                : eventData.layoutType === "theater"
                ? "Seating Layout:"
                : "Ticket Tiers:"}
            </div>
          </div>

          <div className="ed-hero-right">
            <div className="ed-poster-card">
              <img src={eventData.image} alt={eventData.title} />
            </div>
          </div>
        </section>

        {/* Floating Price & Buy Pill Bar */}
        <section className="ed-buy-bar" aria-label="Ticket price and purchase">
          <div className="ed-price-display">
            {totalPrice} {eventData.currency}
          </div>
          <button
            type="button"
            className="ed-buy-btn"
            disabled={!selectedCategory || effectiveSeatCount <= 0}
            onClick={() =>
              setPurchaseModal({
                status: "preview",
                eventTitle: eventData.title,
                categoryName: selectedCategory?.name,
                seats: effectiveSeatCount,
                total: totalPrice,
                currency: eventData.currency,
              })
            }
          >
            Buy
          </button>
        </section>

        {/* Dynamic Venue / Stadium Layout */}
        <section className="ed-layout-section">
          {eventData.layoutType === "stadium" && (
            <StadiumMap
              categories={eventData.categories}
              selectedCategoryId={selectedCategory?.id}
              onSelectCategory={handleSelectCategory}
            />
          )}

          {eventData.layoutType === "theater" && (
            <TheaterLayout
              categories={eventData.categories}
              selectedCategoryId={selectedCategory?.id}
              onSelectCategory={handleSelectCategory}
              currency={eventData.currency}
            />
          )}

          {eventData.layoutType === "general" && (
            <GeneralSeatingLayout
              categories={eventData.categories}
              selectedCategoryId={selectedCategory?.id}
              onSelectCategory={handleSelectCategory}
              currency={eventData.currency}
            />
          )}

          <div className="ed-legend-row" role="list" aria-label="Seating categories legend">
            {eventData.categories.map((cat) => {
              const isSelected = cat.id === selectedCategory?.id;
              const soldOut = cat.availableSeats <= 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="listitem"
                  disabled={soldOut}
                  className={`ed-legend-pill ${isSelected ? "active" : ""} ${soldOut ? "sold-out" : ""}`}
                  onClick={() => handleSelectCategory(cat.id)}
                >
                  <span>{cat.name}</span>
                  <span
                    className="ed-legend-dot"
                    style={{ backgroundColor: soldOut ? UNAVAILABLE_SECTION_COLOR : cat.color }}
                  />
                </button>
              );
            })}
          </div>

          <p className="ed-disclaimer">
            The Map is only a guide - seating categories may be subject to change
            according to the organisers of the event
          </p>
        </section>
      </main>

      {purchaseModal && (
        <div
          className="ed-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ed-modal-title"
        >
          <div className="ed-modal-card">
            <h2 id="ed-modal-title">
              {purchaseModal.status === "preview" ? "Confirm Booking" : "Booking Confirmed"}
            </h2>
            <div className="ed-modal-details">
              <p>
                <strong>Event:</strong> {purchaseModal.eventTitle}
              </p>
              <p>
                <strong>Category:</strong> {purchaseModal.categoryName}
              </p>
              <p>
                <strong>Seats:</strong> {purchaseModal.seats}
              </p>
              <p className="ed-modal-total">
                <strong>Total:</strong> {purchaseModal.total} {purchaseModal.currency}
              </p>
            </div>
            <div className="ed-modal-actions">
              {purchaseModal.status === "preview" ? (
                <>
                  <button
                    type="button"
                    className="ed-modal-secondary"
                    onClick={() => setPurchaseModal(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ed-modal-primary"
                    onClick={handleConfirmBuy}
                  >
                    Confirm &amp; Pay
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
                      navigate("/my-tickets");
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
