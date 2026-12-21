# Event Ticketing API

The Express server runs on `http://localhost:3000`.

In the attendee and organizer Vite apps, requests to `/api/*` are proxied to the backend with the `/api` prefix removed.
For example, a frontend request to `/api/auth/login` becomes `POST http://localhost:3000/auth/login`.

## Authentication

### Register a user

```http
POST /auth/register
Content-Type: application/json
```

Creates a new attendee or organizer account.

#### Request body

```json
{
  "firstName": "Ahmed",
  "lastName": "Mohamed",
  "email": "ahmed@example.com",
  "phone": "201001234567",
  "password": "Password123",
  "role": "Attendee",
  "profileImage": "data:image/jpeg;base64,..."
}
```

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| `firstName` | string | Yes | Must be present |
| `lastName` | string | Yes | Must be present |
| `email` | string | Yes | Stored in lowercase; must not already exist |
| `phone` | string | Yes | 10-15 digits, with no spaces or symbols |
| `password` | string | Yes | 8+ characters with one uppercase letter, one lowercase letter, and one number |
| `role` | string | Yes | `Attendee` or `Organizer` |
| `profileImage` | string | No | Defaults to an empty string |

#### Successful response

```http
201 Created
```

#### Error responses

```json
{ "error": "Request body missing data." }
```

```json
{ "error": "Invalid registration fields." }
```

```json
{ "error": "Invalid account role." }
```

```json
{ "error": "An account with this email already exists." }
```

```json
{ "error": "Password must contain at least 8 characters, including one uppercase letter, one lowercase letter, and one number." }
```

```json
{ "error": "Phone number must be at least 10 numbers long and at most 15." }
```

```json
{ "err": "Registration failed." }
```

Status codes:

| Status | Meaning |
| --- | --- |
| `201` | Account created |
| `400` | Missing or invalid request data |
| `409` | Email is already registered |
| `500` | Database or server error |

### Log in

```http
POST /auth/login
Content-Type: application/json
```

#### Request body

```json
{
  "email": "ahmed@example.com",
  "password": "Password123"
}
```

Both fields must be strings.

#### Successful response

```http
200 OK
```

```json
{
  "token": "<JWT>",
  "role": "Attendee"
}
```

The token expires after one hour and contains `sub`, `email`, and `role` claims.

#### Error responses

```json
{ "error": "Request body missing data." }
```

```json
{ "error": "No such email." }
```

```json
{ "error": "Wrong password." }
```

```json
{ "err": "Authentication failed" }
```

Status codes:

| Status | Meaning |
| --- | --- |
| `200` | Login succeeded |
| `400` | Missing fields or invalid credentials |
| `500` | Database or server error |

### Bearer authentication

Protected endpoints require the login JWT:

```http
Authorization: Bearer <JWT>
```

Authentication failures use these responses:

| Status | Response |
| --- | --- |
| `401` | `{ "error": "Authentication required." }` |
| `403` | `{ "error": "Invalid token." }` |
| `403` | `{ "error": "Expired token." }` |

## Add Event

```http
POST /event
Authorization: Bearer <JWT>
Content-Type: application/json
```

Creates an event for the authenticated organizer. The authenticated user's ID is stored as `organizerId`.

### Request body

```json
{
  "title": "Summer Concert",
  "category": "Concert",
  "description": "An outdoor summer concert.",
  "date": "2027-06-20",
  "time": "20:30",
  "location": {
    "venue": "Cairo Arena",
    "address": "Main Stadium Road",
    "city": "Cairo"
  },
  "tickets": [
    {
      "name": "General",
      "price": 250,
      "totalSeats": 100
    },
    {
      "name": "VIP",
      "price": 500,
      "totalSeats": 25
    }
  ],
  "image": "data:image/jpeg;base64,..."
}
```

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| `title` | string | Yes | May not be empty after trimming |
| `category` | string | Yes | Must be a string |
| `description` | string | Yes | May not be empty after trimming |
| `date` | string | Yes | Real calendar date in `YYYY-MM-DD` format |
| `time` | string | Yes | 24-hour `HH:mm` format |
| `location` | object | Yes | Contains `venue`, `address`, and `city` in the frontend request |
| `tickets` | array | Yes | At least one ticket type |
| `image` | string | Yes | Empty string is allowed; larger Base64 images may be subject to JSON body limits |
| `tickets[].name` | string | Yes | May not be empty after trimming |
| `tickets[].price` | number | Yes | Zero or greater |
| `tickets[].totalSeats` | integer | Yes | Greater than zero |

The event date and time must be in the future. Ticket values are normalized by the backend:

- `availableSeats` is set to `totalSeats`
- `bookedSeats` is set to `0`
- `status` is set to `Upcoming`

### Successful response

```http
201 Created
```

### Error responses

Missing required fields:

```json
"Request body missing data."
```

Other validation failures use:

```json
{ "error": "<validation message>" }
```

Examples include:

```json
{ "error": "Invalid event text fields." }
```

```json
{ "error": "Title and Description cannot be empty." }
```

```json
{ "error": "Date must be a valid date in YYYY-MM-DD format." }
```

```json
{ "error": "Time must be a valid 24-hour time in HH:mm format." }
```

```json
{ "error": "Event date and time cannot be in the past." }
```

```json
{ "error": "Tickets must be provided as a list." }
```

```json
{ "error": "Add at least one ticket type." }
```

```json
{ "error": "Every ticket type needs a name." }
```

```json
{ "error": "Ticket prices must be zero or greater." }
```

```json
{ "error": "Ticket quantities must be positive whole numbers." }
```

```json
{ "err": "Event Creation failed." }
```

Status codes:

| Status | Meaning |
| --- | --- |
| `201` | Event created |
| `400` | Missing or invalid request data |
| `401` | No token or authenticated user is not an organizer |
| `403` | Token is invalid or expired |
| `500` | Database or server error |
