import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import "../shared/global.css";
import "./OrganizerAnalytics.css";
import ticketyLogo from "../../../shared/imgs/Tickety logo.png";
import defaultBanner from "./event-banner.jpg";
import {
  DEFAULT_ORGANIZER,
  fetchEventAnalytics,
  formatCheckInTimestamp,
  normalizeAttendee,
  normalizeEvent,
  reportAttendee,
  updateAttendeeStatus,
} from "./analyticsApi";

const REPORT_REASONS = [
  "Disruptive Behavior",
  "Fraudulent / Duplicate Ticket",
  "Policy Violation",
  "Harassment / Abuse",
  "Suspicious Activity",
  "Other",
];

const PAGE_SIZE = 7;
const NAV_TABS = ["Events", "Attendees", "Sales & Revenue", "Check-in", "Settings"];
const STATUS_FILTERS = ["All", "Checked-In", "Not Checked In", "No-Show"];

const CATEGORY_BADGE_CLASS = [
  "cat-red",
  "cat-amber",
  "cat-blue",
  "cat-green",
  "cat-purple",
];

function getCategoryBadgeClass(categoryName, allCategories) {
  const lower = String(categoryName || "").toLowerCase();
  if (lower.includes("category 1")) return "cat-red";
  if (lower.includes("category 2")) return "cat-amber";
  if (lower.includes("category 3")) return "cat-blue";
  if (lower.includes("category 4")) return "cat-green";
  if (lower.includes("vip")) return "cat-purple";
  const idx = allCategories.indexOf(categoryName);
  return CATEGORY_BADGE_CLASS[Math.max(0, idx) % CATEGORY_BADGE_CLASS.length];
}

function getStatusBadgeClass(status) {
  if (status === "Checked In") return "status-checked-in";
  if (status === "No-Show") return "status-no-show";
  return "status-pending";
}

function matchesStatusFilter(attendeeStatus, activeFilter) {
  if (activeFilter === "All") return true;
  if (activeFilter === "Checked-In") return attendeeStatus === "Checked In";
  return attendeeStatus === activeFilter;
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function exportAttendeesToCsv(rows, currency, eventId) {
  const headers = [
    "Attendee",
    "Email",
    "Ticket ID",
    "Category",
    "Seat / Block",
    "Price",
    "Currency",
    "Status",
    "Check-in Time",
  ];
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        row.name,
        row.email,
        row.ticketId,
        row.category,
        row.seatBlock,
        row.price,
        currency,
        row.status,
        row.checkInTime || "—",
      ]
        .map(escapeCsvCell)
        .join(",")
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `attendees-${eventId || "event"}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildPageNumbers(current, total) {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  if (current <= 3) {
    return [1, 2, 3, 4, "...", total];
  }
  if (current >= total - 2) {
    return [1, "...", total - 3, total - 2, total - 1, total];
  }
  return [1, "...", current - 1, current, current + 1, "...", total];
}

export default function OrganizerAnalytics({
  event: eventProp,
  attendees: attendeesProp,
  organizer: organizerProp,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventId, id } = useParams();
  const resolvedEventId = String(eventId || id || "").replace(/^:+/, "").trim();
  const searchInputRef = useRef(null);

  const initialPassedEvent = eventProp || location.state?.event || null;

  const [activeTab, setActiveTab] = useState("Attendees");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reportError, setReportError] = useState("");
  const [isReporting, setIsReporting] = useState(false);
  const [failedBannerSrc, setFailedBannerSrc] = useState(null);
  const [statusNotice, setStatusNotice] = useState("");
  const [fetchKey, setFetchKey] = useState("");
  const [loadError, setLoadError] = useState("");

  const [loadedData, setLoadedData] = useState(() => ({
    event: initialPassedEvent ? normalizeEvent(initialPassedEvent) : null,
    attendees: Array.isArray(attendeesProp)
      ? attendeesProp.map((item) => normalizeAttendee(item))
      : Array.isArray(location.state?.attendees)
      ? location.state.attendees.map((item) => normalizeAttendee(item))
      : [],
    organizer: organizerProp || DEFAULT_ORGANIZER,
  }));

  useEffect(() => {
    if (initialPassedEvent) {
      return undefined;
    }

    const controller = new AbortController();

    async function load() {
      try {
        const result = await fetchEventAnalytics(resolvedEventId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setLoadedData({
            event: result.event,
            attendees: result.attendees,
            organizer: organizerProp || result.organizer || DEFAULT_ORGANIZER,
          });
          setLoadError("");
          setCurrentPage(1);
          setFetchKey(resolvedEventId || "__missing__");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadedData({
            event: null,
            attendees: [],
            organizer: organizerProp || DEFAULT_ORGANIZER,
          });
          setLoadError(err?.message || "Failed to load event analytics.");
          setFetchKey(resolvedEventId || "__missing__");
        }
      }
    }

    load();
    return () => controller.abort();
  }, [initialPassedEvent, resolvedEventId, organizerProp]);

  // Close row actions dropdown when clicking outside
  useEffect(() => {
    if (!openMenuId) return undefined;
    function handleOutsideClick() {
      setOpenMenuId(null);
    }
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, [openMenuId]);

  const currentTargetKey = resolvedEventId || "__missing__";
  const isLoading = !initialPassedEvent && fetchKey !== currentTargetKey;

  const eventData = loadedData.event;
  const attendees = loadedData.attendees;
  const organizer = organizerProp || loadedData.organizer || DEFAULT_ORGANIZER;

  // Dynamic category filter pills from event tickets + attendee records
  const categoryOptions = useMemo(() => {
    const names = [];
    for (const ticket of eventData?.tickets || []) {
      if (ticket?.name && !names.includes(ticket.name)) {
        names.push(ticket.name);
      }
    }
    for (const row of attendees) {
      if (row.category && !names.includes(row.category)) {
        names.push(row.category);
      }
    }
    return ["All", ...names];
  }, [eventData, attendees]);

  // Live KPI metrics derived from attendee records
  const metrics = useMemo(() => {
    const totalRegistered = attendees.length;
    const checkedInCount = attendees.filter(
      (row) => row.status === "Checked In"
    ).length;
    const totalRevenue = attendees.reduce(
      (sum, row) => sum + (Number(row.price) || 0),
      0
    );
    const pendingCount = Math.max(0, totalRegistered - checkedInCount);
    const checkedInPercent =
      totalRegistered > 0
        ? ((checkedInCount / totalRegistered) * 100).toFixed(1)
        : "0.0";

    return {
      totalRegistered,
      checkedInCount,
      pendingCount,
      totalRevenue,
      checkedInPercent,
    };
  }, [attendees]);

  const filteredAttendees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return attendees.filter((row) => {
      const matchesCat =
        selectedCategory === "All" || row.category === selectedCategory;
      const matchesStatus = matchesStatusFilter(row.status, selectedStatus);
      const matchesQuery =
        !query ||
        row.name.toLowerCase().includes(query) ||
        row.email.toLowerCase().includes(query) ||
        row.ticketId.toLowerCase().includes(query) ||
        row.seatBlock.toLowerCase().includes(query);

      return matchesCat && matchesStatus && matchesQuery;
    });
  }, [attendees, searchQuery, selectedCategory, selectedStatus]);

  async function handleStatusChange(attendee, nextStatus) {
    if (!eventData) return;
    setOpenMenuId(null);
    const prevStatus = attendee.status;
    const prevTime = attendee.checkInTime;
    const checkInTime =
      nextStatus === "Checked In" ? formatCheckInTimestamp() : "";

    setLoadedData((prev) => ({
      ...prev,
      attendees: prev.attendees.map((row) =>
        row.id === attendee.id
          ? { ...row, status: nextStatus, checkInTime }
          : row
      ),
    }));

    const result = await updateAttendeeStatus(
      eventData._id,
      attendee.id,
      nextStatus,
      checkInTime
    );

    if (!result.ok) {
      setLoadedData((prev) => ({
        ...prev,
        attendees: prev.attendees.map((row) =>
          row.id === attendee.id
            ? { ...row, status: prevStatus, checkInTime: prevTime }
            : row
        ),
      }));
      setStatusNotice(result.error || "Failed to update attendee status.");
    } else {
      setStatusNotice(`${attendee.name} marked as ${nextStatus}.`);
    }

    window.setTimeout(() => {
      setStatusNotice("");
    }, 3000);
  }

  function openReportModal(attendee) {
    setOpenMenuId(null);
    setReportTarget(attendee);
    setReportReason(attendee.flagReason || REPORT_REASONS[0]);
    setReportDetails("");
    setReportError("");
  }

  async function handleSubmitReport(e) {
    e.preventDefault();
    if (!eventData || !reportTarget) return;
    if (!reportReason.trim()) {
      setReportError("Please select a reason.");
      return;
    }

    setIsReporting(true);
    setReportError("");

    const result = await reportAttendee(
      eventData._id,
      reportTarget.id,
      reportReason.trim(),
      reportDetails.trim()
    );

    setIsReporting(false);

    if (!result.ok) {
      setReportError(result.error || "Failed to report attendee.");
      return;
    }

    setLoadedData((prev) => ({
      ...prev,
      attendees: prev.attendees.map((row) =>
        row.id === reportTarget.id
          ? { ...row, flaggedByOrganizer: true, flagReason: reportReason.trim() }
          : row
      ),
    }));

    const reportedName = reportTarget.name;
    setReportTarget(null);
    setStatusNotice(`${reportedName} has been flagged and reported.`);
    window.setTimeout(() => {
      setStatusNotice("");
    }, 3000);
  }

  function handleNavClick(tab) {
    if (tab === "Events") {
      navigate("/home");
      return;
    }
    setActiveTab(tab);
    if (tab === "Check-in") {
      setSelectedStatus("Not Checked In");
      setCurrentPage(1);
    } else if (tab === "Attendees") {
      setSelectedStatus("All");
      setCurrentPage(1);
    }
  }

  const headerJsx = (
    <header className="oa-header">
      <div className="oa-header-inner">
        <button
          type="button"
          className="oa-brand"
          onClick={() => navigate("/home")}
        >
          <img src={ticketyLogo} alt="Tickety" className="oa-brand-logo" />
          <span className="oa-brand-text">Tickety</span>
          <span className="oa-dashboard-badge">ORGANIZER DASHBOARD</span>
        </button>

        <nav className="oa-nav" aria-label="Organizer navigation">
          {NAV_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`oa-nav-tab ${activeTab === tab ? "active" : ""}`}
              onClick={() => handleNavClick(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        <div className="oa-header-right">
          <button
            type="button"
            className="oa-icon-btn"
            aria-label="Search attendees"
            onClick={() => searchInputRef.current?.focus()}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4 4" strokeLinecap="round" />
            </svg>
          </button>

          <button
            type="button"
            className="oa-icon-btn"
            aria-label="Notifications"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path
                d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z"
                strokeLinejoin="round"
              />
              <path d="M10.5 20a1.5 1.5 0 0 0 3 0" strokeLinecap="round" />
            </svg>
          </button>

          <div className="oa-org-profile">
            <img
              src={organizer.avatar}
              alt={organizer.name}
              className="oa-org-avatar"
            />
            <div className="oa-org-meta">
              <strong>{organizer.name}</strong>
              <span>{organizer.role}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );

  if (isLoading) {
    return (
      <div className="oa-page">
        {headerJsx}
        <main className="oa-main">
          <section className="oa-table-card" style={{ padding: "32px" }}>
            <h2 className="oa-section-title">Loading event analytics...</h2>
            <p className="oa-cell-muted">
              Fetching data from MongoDB for event ID: {resolvedEventId}
            </p>
          </section>
        </main>
      </div>
    );
  }

  if (loadError || !eventData) {
    return (
      <div className="oa-page">
        {headerJsx}
        <main className="oa-main">
          <section className="oa-table-card" style={{ padding: "32px" }} role="alert">
            <h2 className="oa-section-title">Unable to load analytics</h2>
            <p className="oa-cell-muted">{loadError || "Event not found."}</p>
          </section>
        </main>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(filteredAttendees.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredAttendees.slice(startIdx, startIdx + PAGE_SIZE);
  const pageNumbers = buildPageNumbers(safePage, totalPages);

  const bannerSrc =
    failedBannerSrc === eventData.image ? defaultBanner : eventData.image;

  return (
    <div className="oa-page">
      {headerJsx}

      <main className="oa-main">
        {/* Hero Event Banner */}
        <section className="oa-hero-banner">
          <img
            src={bannerSrc}
            alt={eventData.title}
            className="oa-hero-bg-img"
            onError={() => setFailedBannerSrc(eventData.image)}
          />
          <div className="oa-hero-overlay" />
          <div className="oa-hero-content">
            <h1 className="oa-hero-title">{eventData.title}</h1>
            <p className="oa-hero-cat">{eventData.category}</p>
            <p className="oa-hero-meta">
              {eventData.location.venue || "Venue TBA"} • {eventData.displayDate}
            </p>
            <span className="oa-hero-status-pill">
              Event Status: {eventData.status} /{" "}
              {metrics.totalRegistered.toLocaleString()} Attendees
            </span>
          </div>
        </section>

        {/* KPI Cards Row */}
        <section className="oa-kpi-grid" aria-label="Event summary metrics">
          <article className="oa-kpi-card">
            <span className="oa-kpi-label">Total Registered</span>
            <strong className="oa-kpi-value">
              {metrics.totalRegistered.toLocaleString()}
            </strong>
            <span className="oa-kpi-sub positive">{eventData.trendText}</span>
          </article>

          <article className="oa-kpi-card">
            <span className="oa-kpi-label">Checked-In</span>
            <div className="oa-kpi-progress-head">
              <div className="oa-kpi-ratio">
                <strong>{metrics.checkedInCount.toLocaleString()}</strong>
                <span> / {metrics.totalRegistered.toLocaleString()}</span>
              </div>
              <span className="oa-kpi-percent">{metrics.checkedInPercent}%</span>
            </div>
            <div className="oa-progress-track">
              <div
                className="oa-progress-fill"
                style={{ width: `${metrics.checkedInPercent}%` }}
              />
            </div>
          </article>

          <article className="oa-kpi-card">
            <span className="oa-kpi-label">Revenue</span>
            <strong className="oa-kpi-value">
              {metrics.totalRevenue.toLocaleString()} {eventData.currency}
            </strong>
            <span className="oa-kpi-sub">Ticket sales total</span>
          </article>

          <article className="oa-kpi-card">
            <span className="oa-kpi-label">Pending Check-In</span>
            <strong className="oa-kpi-value">
              {metrics.pendingCount.toLocaleString()}
            </strong>
            <span className="oa-kpi-sub">Remaining</span>
          </article>
        </section>

        {/* Attendee Management Section */}
        <section className="oa-management-section">
          <div className="oa-section-title-row">
            <h2 className="oa-section-title">Attendee Management</h2>
            {statusNotice && (
              <span className="oa-status-toast" role="status">
                {statusNotice}
              </span>
            )}
          </div>

          <div className="oa-table-card">
            {/* Toolbar */}
            <div className="oa-toolbar">
              <div className="oa-search-block">
                <span className="oa-list-heading">
                  Attendee List ({filteredAttendees.length.toLocaleString()} total)
                </span>
                <div className="oa-search-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="M16 16l4 4" strokeLinecap="round" />
                  </svg>
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search attendee by name, ticket ID, or email..."
                    aria-label="Search attendees"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                </div>
              </div>

              <div className="oa-filter-group">
                <span className="oa-filter-label">Category</span>
                <div className="oa-pill-group">
                  {categoryOptions.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`oa-filter-pill ${
                        selectedCategory === cat ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedCategory(cat);
                        setCurrentPage(1);
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="oa-filter-group">
                <span className="oa-filter-label">Status</span>
                <div className="oa-pill-group">
                  {STATUS_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`oa-filter-pill ${
                        selectedStatus === status ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedStatus(status);
                        setCurrentPage(1);
                      }}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className="oa-csv-btn"
                disabled={filteredAttendees.length === 0}
                onClick={() =>
                  exportAttendeesToCsv(
                    filteredAttendees,
                    eventData.currency,
                    eventData._id
                  )
                }
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                  <path d="M12 4v11" strokeLinecap="round" />
                  <path d="M7.5 11l4.5 4.5 4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M5 19h14" strokeLinecap="round" />
                </svg>
                <span>Download CSV</span>
              </button>
            </div>

            {/* Table */}
            <div className="oa-table-scroll">
              <table className="oa-table">
                <thead>
                  <tr>
                    <th>ATTENDEE</th>
                    <th>EMAIL</th>
                    <th>TICKET ID</th>
                    <th>CATEGORY</th>
                    <th>SEAT / BLOCK</th>
                    <th>PRICE</th>
                    <th>STATUS</th>
                    <th>CHECK-IN TIME</th>
                    <th className="oa-th-actions">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="oa-empty-row">
                        {attendees.length === 0
                          ? "No bookings found for this event yet."
                          : "No attendees match your current filters."}
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => (
                      <tr key={row.id}>
                        <td className="oa-cell-name">
                          <span>{row.name}</span>
                          {row.flaggedByOrganizer && (
                            <span
                              className="oa-flag-badge"
                              title={row.flagReason ? `Flagged: ${row.flagReason}` : "Flagged by organizer"}
                            >
                              Flagged
                            </span>
                          )}
                        </td>
                        <td className="oa-cell-muted">{row.email}</td>
                        <td className="oa-cell-ticket">{row.ticketId}</td>
                        <td>
                          <span
                            className={`oa-cat-badge ${getCategoryBadgeClass(
                              row.category,
                              categoryOptions
                            )}`}
                          >
                            {row.category}
                          </span>
                        </td>
                        <td className="oa-cell-muted">{row.seatBlock}</td>
                        <td className="oa-cell-price">
                          {row.price} {eventData.currency}
                        </td>
                        <td>
                          <span
                            className={`oa-status-badge ${getStatusBadgeClass(
                              row.status
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="oa-cell-muted">
                          {row.checkInTime || "—"}
                        </td>
                        <td className="oa-cell-actions">
                          <div
                            className="oa-action-wrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="oa-action-btn"
                              aria-label={`Actions for ${row.name}`}
                              onClick={() =>
                                setOpenMenuId((prev) =>
                                  prev === row.id ? null : row.id
                                )
                              }
                            >
                              ···
                            </button>

                            {openMenuId === row.id && (
                              <div className="oa-action-menu" role="menu">
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() =>
                                    handleStatusChange(row, "Checked In")
                                  }
                                >
                                  Check In
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() =>
                                    handleStatusChange(row, "Not Checked In")
                                  }
                                >
                                  Mark Pending
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="danger"
                                  onClick={() =>
                                    handleStatusChange(row, "No-Show")
                                  }
                                >
                                  Flag No-Show
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  className="danger"
                                  onClick={() => openReportModal(row)}
                                >
                                  Report Attendee
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="oa-pagination">
              <span className="oa-page-summary">
                {filteredAttendees.length === 0
                  ? "Showing 0 attendees"
                  : `Showing ${startIdx + 1}-${Math.min(
                      startIdx + PAGE_SIZE,
                      filteredAttendees.length
                    )} of ${filteredAttendees.length.toLocaleString()} attendees`}
              </span>

              <div className="oa-page-controls">
                <button
                  type="button"
                  className="oa-page-nav"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  ‹ Previous
                </button>

                {pageNumbers.map((num, idx) =>
                  num === "..." ? (
                    <span key={`ellipsis-${idx}`} className="oa-page-ellipsis">
                      …
                    </span>
                  ) : (
                    <button
                      key={num}
                      type="button"
                      className={`oa-page-num ${
                        safePage === num ? "active" : ""
                      }`}
                      onClick={() => setCurrentPage(num)}
                    >
                      {num}
                    </button>
                  )
                )}

                <button
                  type="button"
                  className="oa-page-nav"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  Next ›
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {reportTarget && (
        <div
          className="oa-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="oa-report-title"
          onClick={() => !isReporting && setReportTarget(null)}
        >
          <form
            className="oa-modal-card"
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="oa-report-title">Report Attendee</h3>
            <p className="oa-modal-sub">
              Flagging <strong>{reportTarget.name}</strong> ({reportTarget.ticketId})
            </p>

            <label className="oa-modal-field">
              <span>Reason</span>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              >
                {REPORT_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </label>

            <label className="oa-modal-field">
              <span>Additional Details (optional)</span>
              <textarea
                rows={3}
                placeholder="Describe what happened..."
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
              />
            </label>

            {reportError && (
              <p className="oa-modal-error" role="alert">
                {reportError}
              </p>
            )}

            <div className="oa-modal-actions">
              <button
                type="button"
                className="oa-modal-secondary"
                disabled={isReporting}
                onClick={() => setReportTarget(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="oa-modal-danger"
                disabled={isReporting}
              >
                {isReporting ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
