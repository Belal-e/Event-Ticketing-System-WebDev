# Event Ticketing Platform

A two-app web platform built with **React + Vite** (and Node/Express + MongoDB for the upcoming backend):
* **Attendee App (`attendee-app/`)** : Browse, search, and filter events, book tickets, view QR tickets, rate/comment, and view AI comment summaries.
* **Organizer App (`organizer-app/`)** : Create, edit, and cancel events, define ticket tiers, view bookings, scan/check in attendees, and flag no-shows.

> **Colors, Fonts & Design Rules:** See [`styles.md`](./styles.md). Shared styles and fonts are already set up inside `src/shared/` in both apps.

---

## 1. Prerequisites (Install Once)

1. **Node.js:** Download and install the standard **Windows Installer (`.msi`)** from [nodejs.org](https://nodejs.org/) (recommended so `npm` works in every terminal automatically).
2. **Git & VS Code:** Make sure Git Bash and VS Code are installed.
3. **Verify your install** (open a **new** terminal window after installing Node):
   ```bash
   node -v
   npm -v
   ```
   Both should print version numbers.

---

## 2. Project Structure & Folder Ownership

Everything lives in one repo, split into two independent Vite apps:

```text
Event-Ticketing-System-WebDev/
├── attendee-app/          # Attendee Web App (Vite + React)
│   └── src/
│       ├── shared/        # global.css + GoogleSansFlex.ttf
│       ├── belal-home/
│       ├── khaled-auth/
│       ├── omar-tickets/
│       ├── philo-details/
│       └── ziad-all-events/
├── organizer-app/         # Organizer Web App (Vite + React)
│   └── src/
│       ├── shared/        # global.css + GoogleSansFlex.ttf
│       ├── fares-org-home/
│       ├── khaled-new-event/
│       ├── philo-analytics/
│       └── ziad-edit-event/
├── backend/               # Shared API (Express + MongoDB — coming later)
├── styles.md              # Color palette, fonts & UI rules
└── README.md
```

### Who Works Where
Stick to your assigned folder(s) so we don't trigger merge conflicts:

| Member | `attendee-app/src/` | `organizer-app/src/` |
| :--- | :--- | :--- |
| **Belal** | `belal-home/`, `shared/` | `shared/` |
| **Fares** | — | `fares-org-home/` |
| **Khaled** | `khaled-auth/` (Login / Signup) | `khaled-new-event/` (Org Login & Create Event) |
| **Omar** | `omar-tickets/` (My Tickets & QR) | — |
| **Philo** | `philo-details/` (Details, Comments, AI Summary) | `philo-analytics/` (Bookings, Check-in, Flagging) |
| **Ziad** | `ziad-all-events/` (Browse, Search, Filter) | `ziad-edit-event/` (Edit & Cancel Events) |

---

## 3. Running the Project Locally

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/Belal-e/Event-Ticketing-System-WebDev.git](https://github.com/Belal-e/Event-Ticketing-System-WebDev.git)
   cd Event-Ticketing-System-WebDev
   ```

2. **Go into the app you are working on** (`attendee-app` **or** `organizer-app`):
   ```bash
   cd attendee-app
   ```

3. **Install dependencies** (only needed the first time, or when packages change):
   ```bash
   npm install
   ```

4. **Start the local server:**
   ```bash
   npm run dev
   ```
   Open the link printed in your terminal (usually `http://localhost:5173/`). If you run both apps at the same time in two terminals, Vite will automatically put the second one on `http://localhost:5174/`.

5. **Stop the server** when you're done by pressing `Ctrl + C` in the terminal.

---

## 4. Building & Previewing Your Page

1. Create your `.jsx` and `.css` files inside **your assigned folder** (e.g., `src/omar-tickets/MyTickets.jsx` and `MyTickets.css`).
2. Once you add real files to your folder, you can delete the `keep.txt` placeholder inside it.
3. Import the shared stylesheet at the top of your `.jsx` file so you get the project font and color variables:
   ```jsx
   import "../shared/global.css";
   import "./YourPage.css";
   ```
4. **To preview your page locally:** Temporarily render your component inside that app's `src/App.jsx` and save (`Ctrl + S`). Vite updates the browser live.

---
