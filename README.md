# Microsoft Teams Calendar Dashboard

A full-stack application that authenticates users with Microsoft/Outlook accounts and displays their Teams meetings and calendar events in a beautiful dashboard.

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [File Descriptions](#file-descriptions)
- [Authentication Flow](#authentication-flow)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [How It Works](#how-it-works)
- [Environment Variables](#environment-variables)
- [Troubleshooting](#troubleshooting)

---

## 🎯 Project Overview

This application:
- 🔐 Authenticates users using Microsoft OAuth 2.0 (Azure AD)
- 📅 Fetches calendar events from Microsoft Graph API
- 🤝 Displays Teams meetings with join links
- 📊 Shows meeting statistics and analytics
- 💾 Stores user tokens securely in PostgreSQL
- 🎨 Provides an intuitive dashboard UI with React

**Target Users:** Anyone with a Microsoft 365 or Outlook.com account

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React)                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Login.jsx   │  │Dashboard.jsx │  │ AuthContext  │      │
│  └────────┬─────┘  └──────┬───────┘  └──────┬───────┘      │
│           │               │                  │              │
│  ────────────────────────────────────────────────────────── │
│  API Interceptor (src/api/index.js)                        │
│  Automatically adds Authorization header                   │
└──────────────────┬─────────────────────────────────────────┘
                   │ HTTP Requests
                   ▼
┌─────────────────────────────────────────────────────────────┐
│                  Backend (Node.js/Express)                 │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ auth.js  │  │ meetings.js  │  │  middleware  │          │
│  │ OAuth    │  │ Graph API    │  │ JWT verify   │          │
│  └────┬─────┘  └──────┬───────┘  └──────┬───────┘          │
│       │               │                  │                 │
│ ─────────────────────────────────────────────────────────── │
│  Database Connection (db/index.js)                         │
└──────────────────┬─────────────────────────────────────────┘
                   │ SQL Queries
                   ▼
┌─────────────────────────────────────────────────────────────┐
│          PostgreSQL Database                               │
│  ┌──────────────────────────────────────────────────┐      │
│  │ Table: users                                     │      │
│  │  - id (PK)                                       │      │
│  │  - ms_id (Microsoft Graph User ID)               │      │
│  │  - email                                         │      │
│  │  - name                                          │      │
│  │  - access_token (encrypted)                      │      │
│  │  - refresh_token (encrypted)                     │      │
│  │  - token_expiry                                  │      │
│  └──────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## 💻 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 | UI Components |
| | Vite | Build tool & dev server |
| | Axios | HTTP client |
| | React Router | Page navigation |
| **Backend** | Node.js | Runtime |
| | Express | Web framework |
| | Axios | HTTP requests |
| | JWT | Token authentication |
| | PostgreSQL | Database |
| **Auth** | Microsoft Azure AD | OAuth 2.0 provider |
| **API** | Microsoft Graph | Calendar data |

---

## 📁 Project Structure

```
Login/
├── backend/
│   ├── index.js                 # Server entry point
│   ├── setup-db.js              # Database initialization
│   ├── package.json             # Dependencies
│   ├── db/
│   │   └── index.js             # Database connection
│   ├── middleware/
│   │   └── auth.js              # JWT verification middleware
│   └── routes/
│       ├── auth.js              # OAuth & login endpoints
│       └── meetings.js          # Calendar API endpoints
│
├── frontend/
│   ├── index.html               # HTML template
│   ├── vite.config.js           # Vite configuration
│   ├── package.json             # Dependencies
│   ├── eslint.config.js         # Linting rules
│   └── src/
│       ├── main.jsx             # React entry point
│       ├── App.jsx              # Main app component
│       ├── index.css            # Global styles
│       ├── api/
│       │   └── index.js         # Axios instance with interceptors
│       ├── context/
│       │   └── AuthContext.jsx  # Authentication state management
│       └── pages/
│           ├── Login.jsx        # Login page
│           ├── Login.css        # Login styles
│           ├── Dashboard.jsx    # Main dashboard page
│           └── Dashboard.css    # Dashboard styles
│
└── README.md                    # This file
```

---

## 🔧 Setup Instructions

### Prerequisites
- Node.js 16+ 
- PostgreSQL 12+
- Microsoft Azure AD tenant (or free Outlook.com account)

### 1. Clone & Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb login_db

# Run initialization
cd backend
node setup-db.js
```

### 3. Environment Variables

Create `.env` file in `/backend`:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
DB_NAME=login_db
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432

# Microsoft OAuth
MICROSOFT_CLIENT_ID=your_client_id
MICROSOFT_CLIENT_SECRET=your_client_secret
MICROSOFT_TENANT_ID=your_tenant_id

# URLs
REDIRECT_URI=http://localhost:5000/auth/callback
CLIENT_URL=http://localhost:5173

# JWT
JWT_SECRET=your_jwt_secret_key
```

**Get Microsoft Credentials:**
1. Go to [Azure Portal](https://portal.azure.com)
2. Register new app in Azure AD
3. Create client secret
4. Add redirect URI: `http://localhost:5000/auth/callback`

### 4. Start Development Servers

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

Visit `http://localhost:5173`

---

## 📄 File Descriptions

### Backend Files

#### `index.js` - Server Entry Point
**Purpose:** Starts the Express server and registers all routes

**Key Functions:**
- Initializes Express app
- Registers routes (`/auth`, `/meetings`)
- Starts listening on configured port
- Enables CORS for frontend requests

**Code:**
```javascript
const express = require('express');
const authRoutes = require('./routes/auth');
const meetingsRoutes = require('./routes/meetings');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/auth', authRoutes);
app.use('/meetings', meetingsRoutes);
```

---

#### `db/index.js` - Database Connection
**Purpose:** Manages PostgreSQL connection pool

**Key Functions:**
- Creates connection pool
- Executes SQL queries
- Handles connection pooling for performance

**Code concept:**
```javascript
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

module.exports = {
  query: (text, params) => pool.query(text, params),
};
```

---

#### `setup-db.js` - Database Initialization
**Purpose:** Creates database tables on first run

**Tables Created:**
- `users` - Stores user data and tokens

**Code concept:**
```javascript
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  ms_id VARCHAR UNIQUE NOT NULL,
  email VARCHAR NOT NULL,
  name VARCHAR NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  token_expiry TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

#### `middleware/auth.js` - JWT Verification
**Purpose:** Protects routes that require authentication

**How It Works:**
1. Extracts JWT token from `Authorization: Bearer {token}` header
2. Verifies token signature with `JWT_SECRET`
3. Attaches user info to `req.user` if valid
4. Returns 401 if missing or invalid

**Code concept:**
```javascript
module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const token = authHeader.split(' ')[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

---

#### `routes/auth.js` - OAuth & Authentication
**Purpose:** Handles Microsoft OAuth login/logout flow

**Endpoints:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/auth/login` | GET | Redirects to Microsoft login |
| `/auth/callback` | GET | Handles OAuth callback & creates JWT |
| `/auth/me` | GET | Returns current user info |
| `/auth/logout` | POST | Logs out user |

**Detailed Flow:**

**1. `/login` Endpoint:**
- Creates OAuth authorization URL with scopes
- Scopes requested: `User.Read`, `Calendars.Read`, `OnlineMeetings.Read`
- Uses `microsoftonline.com/common` for personal accounts
- User is redirected to Microsoft login page

**2. `/callback` Endpoint:**
- Receives authorization code from Microsoft
- Exchanges code for access & refresh tokens
- Calls Microsoft Graph `/me` endpoint to get user info
- Stores/updates user in database with tokens
- Creates JWT token for frontend
- Redirects to dashboard with JWT

**3. `/me` Endpoint:**
- Verifies JWT token
- Returns authenticated user data
- Used by frontend to check login status

---

#### `routes/meetings.js` - Calendar & Meetings API
**Purpose:** Fetches calendar data from Microsoft Graph API

**Endpoints:**

| Endpoint | Method | QueryParams | Purpose |
|----------|--------|-------------|---------|
| `/meetings` | GET | `?days=7` | Get upcoming meetings |
| `/meetings/stats` | GET | `?days=30` | Get meeting statistics |
| `/meetings/test-permissions` | GET | — | Diagnose API permissions |

**Helper Function: `getValidToken(userId)`**
- Fetches stored tokens from database
- Checks if token is expiring soon (within 5 minutes)
- If expiring, refreshes token using refresh_token
- Returns valid access token

**Detailed Endpoints:**

**1. `GET /meetings?days=7`**
- Requires: JWT authentication
- Calls: `/me/calendarView` from Microsoft Graph
- Date range: ±(days/2) from today
- Returns: Array of meetings with details
- Fields: subject, start time, end time, organizer, attendees, Teams join URL

```javascript
// Example response
{
  "meetings": [
    {
      "subject": "Web stack",
      "start": { "dateTime": "2026-03-29T08:00:00Z" },
      "end": { "dateTime": "2026-03-29T08:30:00Z" },
      "isOnlineMeeting": true,
      "onlineMeeting": { "joinUrl": "https://teams.live.com/meet/..." },
      "organizer": { "emailAddress": { "name": "Vishnu R Das" } }
    }
  ],
  "count": 1
}
```

**2. `GET /meetings/stats?days=30`**
- Returns aggregated statistics:
  - Total meetings
  - Upcoming meetings
  - Teams/online meetings
  - Total hours in meetings

```javascript
{
  "total": 10,
  "upcoming": 5,
  "teams": 7,
  "hours": "12.5"
}
```

**3. `GET /meetings/test-permissions`**
- Comprehensive diagnostics endpoint
- Tests: `/me`, `/calendars`, `/events`, `/calendarView`
- Returns: Status + data for each endpoint
- Useful for debugging permission issues

---

### Frontend Files

#### `src/index.css` - Global Styles
**Purpose:** Global CSS for entire application

**Key Styles:**
- CSS variables for colors & spacing
- Responsive layout rules
- Font definitions

---

#### `src/main.jsx` - React Entry Point
**Purpose:** Mounts React app to DOM

**Code:**
```javascript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(<App />)
```

---

#### `src/App.jsx` - Main App Component
**Purpose:** Root component that handles routing

**Structure:**
```javascript
- <BrowserRouter>
  - <AuthProvider>
    - <Routes>
      - <Route path="/" element={<Login />} />
      - <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  </AuthProvider>
</BrowserRouter>
```

**Features:**
- Wraps app with AuthProvider for auth state
- Sets up routing between pages
- Redirects based on authentication status

---

#### `src/api/index.js` - Axios Instance & Interceptors
**Purpose:** Centralized HTTP client with auto-token injection

**Key Features:**
1. **Request Interceptor:**
   - Automatically adds `Authorization: Bearer {token}` header
   - Reads token from localStorage
   - Logs requests in development

2. **Response Interceptor:**
   - Catches 401 (Unauthorized) responses
   - Clears token from localStorage
   - Redirects to login page

**Code Concept:**
```javascript
const api = axios.create({ baseURL: 'http://localhost:5000' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);
```

**Usage in Components:**
```javascript
import api from '../api';

const { data } = await api.get('/meetings?days=7');
// No need to manually add Authorization header!
```

---

#### `src/context/AuthContext.jsx` - Authentication State
**Purpose:** Manages global authentication state

**Provides:**
- `user` - Current logged-in user object
- `getToken()` - Retrieves token from localStorage
- `logout()` - Clears token and resets state

**Code Concept:**
```javascript
const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if token exists on mount
    const token = localStorage.getItem('token');
    if (token) {
      // Decode JWT to get user info
      const decoded = jwtDecode(token);
      setUser(decoded);
    }
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, getToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

---

#### `src/pages/Login.jsx` - Login Page
**Purpose:** User login interface

**Features:**
- Displays login button
- Redirects to `/auth/login` backend endpoint
- Backend handles OAuth flow
- After auth, user is redirected to dashboard

**Flow:**
1. User clicks "Sign in with Microsoft"
2. Frontend sends to `/auth/login`
3. User logs in on Microsoft page
4. Microsoft redirects to `/auth/callback` with authorization code
5. Backend exchanges code for tokens
6. Frontend receives JWT token in URL
7. Frontend stores token and redirects to `/dashboard`

---

#### `src/pages/Dashboard.jsx` - Main Dashboard
**Purpose:** Displays calendar and meetings

**Components:**
1. **Header (Topbar)**
   - App title
   - User profile with initials
   - Sign out button

2. **Toolbar**
   - Date range selector (7, 14, 30 days)
   - Refresh button

3. **Stats Row**
   - Total meetings
   - Upcoming meetings
   - Teams meetings
   - Total hours

4. **Meeting Cards**
   - Organized by: Live → Upcoming → Past
   - Each card shows:
     - Meeting subject
     - Date & time
     - Duration
     - Organizer name
     - Attendee count
     - "Join Meeting" button for Teams calls

**Key Functions:**

**`fetchMeetings(days)`**
```javascript
// Calls both endpoints in parallel
const [mRes, sRes] = await Promise.all([
  api.get(`/meetings?days=${days}`),
  api.get(`/meetings/stats?days=${days}`),
]);
```

**Meeting Status Detection:**
```javascript
const now = new Date();
const start = new Date(meeting.start.dateTime);
const end = new Date(meeting.end.dateTime);

const isLive = start <= now && end >= now;
const isPast = end < now;
const isUpcoming = start > now;
```

---

## 🔐 Authentication Flow

```
┌──────────────────────────────────────────────────────────────┐
│ 1. User clicks "Sign in with Microsoft"                      │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│ Frontend sends to: http://localhost:5000/auth/login           │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│ Backend redirects to Microsoft:                              │
│ https://login.microsoftonline.com/common/oauth2/v2.0/auth... │
│ Params:                                                      │
│ - client_id: your_app_id                                     │
│ - redirect_uri: http://localhost:5000/auth/callback          │
│ - scope: User.Read Calendars.Read OnlineMeetings.Read        │
│ - response_type: code                                        │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│ User logs in with Microsoft account on Microsoft page        │
│ User grants permissions                                      │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│ Microsoft redirects back to:                                 │
│ http://localhost:5000/auth/callback?code=xyz...             │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│ Backend exchange flow:                                       │
│ 1. Extract authorization code from URL                       │
│ 2. POST to Microsoft token endpoint with code                │
│ 3. Receive: access_token, refresh_token, expires_in         │
│ 4. Call Graph API /me with access_token                      │
│ 5. Get user info: id, email, displayName                     │
│ 6. Store/update user in database with tokens                 │
│ 7. Create JWT token containing user info                     │
│ 8. Redirect to frontend with JWT in URL                      │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│ Frontend receives JWT and stores in localStorage              │
│ localStorage.setItem('token', jwt)                           │
│ Redirects to /dashboard                                      │
└──────────────┬───────────────────────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────┐
│ Dashboard page loads:                                        │
│ 1. Gets token from localStorage                              │
│ 2. Calls api.get('/meetings?days=7')                         │
│ 3. Interceptor adds Authorization header with token          │
│ 4. Backend middleware verifies JWT                           │
│ 5. Backend fetches calendar from Microsoft Graph             │
│ 6. Displays meetings in dashboard                            │
└──────────────────────────────────────────────────────────────┘
```

---

## 💾 Database Schema

### users Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | SERIAL PK | Unique identifier |
| `ms_id` | VARCHAR UNIQUE | Microsoft Graph user ID |
| `email` | VARCHAR | User email |
| `name` | VARCHAR | User display name |
| `access_token` | TEXT | Microsoft Graph access token |
| `refresh_token` | TEXT | Refresh token for getting new access tokens |
| `token_expiry` | TIMESTAMP | When access token expires |
| `created_at` | TIMESTAMP | Account creation time |

**Indexes:**
- Primary key on `id`
- Unique constraint on `ms_id` (prevents duplicates)

---

## 🔌 API Endpoints

### Auth Routes

#### `GET /auth/login`
Initiates OAuth login flow
- **Returns:** Redirects to Microsoft login
- **Status:** 302 Redirect

#### `GET /auth/callback?code=xxx`
Handles OAuth callback (called by Microsoft)
- **Query:** `code` - Authorization code from Microsoft
- **Returns:** Redirects to dashboard with JWT
- **Status:** 302 Redirect

#### `GET /auth/me`
Get current user info
- **Requires:** JWT token in Authorization header
- **Returns:** 
```json
{
  "user": {
    "userId": 123,
    "msId": "user_id",
    "email": "user@outlook.com",
    "name": "John Doe"
  }
}
```
- **Status:** 200 OK

#### `POST /auth/logout`
Logout user (client-side)
- **Returns:** `{ "success": true }`
- **Status:** 200 OK

---

### Meetings Routes

#### `GET /meetings?days=7`
Get calendar events
- **Requires:** JWT token in Authorization header
- **Query:**
  - `days` - Number of days to fetch (default: 7)
- **Returns:**
```json
{
  "meetings": [
    {
      "subject": "Team Meeting",
      "start": { "dateTime": "2026-04-18T10:00:00Z" },
      "end": { "dateTime": "2026-04-18T11:00:00Z" },
      "isOnlineMeeting": true,
      "onlineMeeting": { "joinUrl": "https://teams.live.com/meet/..." },
      "organizer": { "emailAddress": { "name": "John Doe" } },
      "attendees": [...]
    }
  ],
  "count": 1
}
```
- **Status:** 200 OK
- **Error:** 401 if unauthorized, 500 if API call fails

#### `GET /meetings/stats?days=30`
Get meeting statistics
- **Requires:** JWT token in Authorization header
- **Query:**
  - `days` - Number of days to analyze (default: 30)
- **Returns:**
```json
{
  "total": 10,
  "upcoming": 3,
  "teams": 7,
  "hours": "12.5"
}
```
- **Status:** 200 OK

#### `GET /meetings/test-permissions`
Diagnostic endpoint to test API permissions
- **Requires:** JWT token in Authorization header
- **Returns:** Status of all tested endpoints
- **Status:** 200 OK
- **Use Case:** Debugging permission/authentication issues

---

## 🔄 How It Works

### Complete Flow: User Opens Dashboard

```
1. User opens http://localhost:5173/dashboard
   └─ React checks if token exists in localStorage
   └─ If not → redirects to /
   └─ If yes → continues to Dashboard

2. Dashboard.jsx mounts
   └─ Calls useEffect(() => { fetchMeetings(days) }, [days])

3. fetchMeetings() function executes
   └─ Calls: api.get('/meetings?days=7')
   └─ Calls: api.get('/meetings/stats?days=7')
   └─ Both calls are in Promise.all() (parallel)

4. API Interceptor adds token
   └─ axios.interceptors.request.use()
   └─ Gets token from localStorage
   └─ Adds: Authorization: Bearer {jwt_token}
   └─ Sends requests

5. Backend receives requests
   └─ Middleware (auth.js) verifies JWT
   └─ Extracts userId from JWT payload
   └─ Calls next() to proceed

6. Meetings route handler
   └─ Calls: getValidToken(userId)
   └─ Checks token expiry in database
   └─ If expiring -> refreshes token with Microsoft
   └─ Gets valid access_token

7. Call Microsoft Graph API
   └─ GET https://graph.microsoft.com/v1.0/me/calendarView
   └─ Headers: Authorization: Bearer {access_token}
   └─ Query params: startDateTime, endDateTime, $select, $top
   └─ Microsoft returns calendar events

8. Backend processes events
   └─ Filters fields
   └─ Formats timestamps
   └─ Returns to frontend

9. Frontend receives and displays
   └─ Updates state: setMeetings(data)
   └─ setStats(data)
   └─ Dashboard re-renders with data
   └─ MeetingCards display in UI

10. User interacts
    └─ Clicks date range buttons
    └─ Clicks refresh button
    └─ Cycle repeats from step 3
```

### Token Refresh Flow

**Scenario:** Access token expires while user is viewing dashboard

```
1. User clicks refresh button after 1 hour
   └─ fetchMeetings() called
   └─ API request sent with old token

2. Backend receives request
   └─ Middleware verifies JWT (still valid - expires in 24h)
   └─ Routes getValidToken(userId)

3. getValidToken() checks expiry
   └─ Gets tokens from database
   └─ Checks if expiry < now + 5 minutes
   └─ YES → Token expiring soon
   └─ Calls Microsoft token endpoint with refresh_token

4. Microsoft returns new access_token
   └─ Backend stores in database
   └─ Updates token_expiry

5. Uses new token to fetch calendar
   └─ Calls Graph API with new token
   └─ Gets fresh calendar data

6. Returns data to frontend
   └─ Dashboard updates with new data
```

### Token Expiration & Logout Flow

**Scenario:** Frontend JWT expires (24 hours) during session

```
1. User makes API request with expired JWT
   └─ api.get('/meetings')

2. Middleware tries to verify JWT
   └─ jwt.verify() throws error
   └─ Returns 401 Unauthorized

3. API interceptor catches 401
   └─ response.interceptors catches error
   └─ localStorage.removeItem('token')
   └─ window.location.href = '/'
   └─ Redirects to login page

4. User sees login page
   └─ Must re-login to get new JWT
```

---

## 🌍 Environment Variables

Create a `.env` file in the `/backend` directory:

```env
# ========== SERVER ==========
PORT=5000
NODE_ENV=development

# ========== DATABASE ==========
DB_NAME=login_db
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432

# ========== MICROSOFT OAUTH ==========
# Get these from Azure Portal
# https://portal.azure.com → Azure AD → App registrations

MICROSOFT_CLIENT_ID=12345678-1234-1234-1234-123456789012
MICROSOFT_CLIENT_SECRET=your_client_secret_here
MICROSOFT_TENANT_ID=abcdef12-3456-7890-abcd-ef1234567890

# ========== URLS ==========
REDIRECT_URI=http://localhost:5000/auth/callback
CLIENT_URL=http://localhost:5173

# ========== JWT ==========
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your_jwt_secret_key_here_minimum_32_characters
```

---

## 🐛 Troubleshooting

### Issue: 401 Unauthorized on API calls

**Symptoms:**
- Calendar doesn't load
- Console error: "Unauthorized"
- API returns 401 status

**Solutions:**
1. Check if token exists in localStorage:
   ```javascript
   console.log(localStorage.getItem('token'));
   ```

2. Re-login to get fresh token:
   - Log out: Click "Sign out" button
   - Clear localStorage: `localStorage.clear()`
   - Log back in

3. Check JWT expiry (valid for 24 hours):
   ```javascript
   const token = localStorage.getItem('token');
   const decoded = JSON.parse(atob(token.split('.')[1]));
   console.log(new Date(decoded.exp * 1000)); // Expiry date
   ```

---

### Issue: "Calendars.Read" permission denied

**Symptoms:**
- Calendar API returns 403 Forbidden
- Error: "Insufficient privileges"

**Causes:**
- Scope mismatch in auth flow
- Token generated with wrong scopes
- Using tenant-specific endpoint for personal account

**Solutions:**
1. Clear stored tokens and re-login to get fresh token with correct scopes
2. Verify scopes in `auth.js`:
   ```javascript
   // Should include 'Calendars.Read'
   const SCOPES = [..., 'Calendars.Read', ...];
   ```
3. Use `common` endpoint for personal accounts (already fixed)

---

### Issue: Database connection error

**Symptoms:**
- Backend won't start
- Error: "ECONNREFUSED 127.0.0.1:5432"

**Solutions:**
1. Start PostgreSQL:
   ```bash
   # Windows
   net start postgresql-x64-15
   
   # Mac
   brew services start postgresql
   
   # Linux
   sudo service postgresql start
   ```

2. Verify database exists:
   ```bash
   psql -l
   ```

3. Run setup again:
   ```bash
   node setup-db.js
   ```

---

### Issue: CORS errors

**Symptoms:**
- Frontend can't reach backend
- Browser error: "Access to XMLHttpRequest blocked by CORS"

**Solutions:**
1. Verify backend is running on port 5000:
   ```bash
   # Backend
   npm run dev # Should show: Server running on port 5000
   ```

2. Check CORS config in `index.js`:
   ```javascript
   app.use(cors()); // Should be enabled
   ```

3. Verify CLIENT_URL in `.env` matches frontend:
   ```
   CLIENT_URL=http://localhost:5173
   ```

---

### Issue: Microsoft login redirects to blank page

**Symptoms:**
- Clicking login button shows blank page
- URL is `/auth/callback?code=...` but nothing loads

**Solutions:**
1. Check backend is running:
   ```bash
   curl http://localhost:5000/auth/callback?code=test
   ```

2. Verify redirect URI in Azure AD matches `.env`:
   - Azure Portal → App registration → Redirect URI
   - Should be: `http://localhost:5000/auth/callback`

3. Check CLIENT_URL in `.env` is correct:
   ```env
   CLIENT_URL=http://localhost:5173
   ```

---

### Issue: "RefreshTokenNotFound" or token refresh fails

**Symptoms:**
- Error after 1+ hour of using app
- Calendar stops loading
- Can't refresh meetings

**Causes:**
- Refresh token expired
- Database corruption
- Scopes issue during refresh

**Solutions:**
1. Log out and re-login to get fresh tokens
2. Clear database and restart:
   ```bash
   dropdb login_db
   npm run setup-db
   ```
3. Check refresh scope matches access scope in `meetings.js`

---

## 📚 Additional Resources

- [Microsoft Graph API Docs](https://docs.microsoft.com/en-us/graph/overview)
- [Azure AD OAuth 2.0](https://docs.microsoft.com/en-us/azure/active-directory/develop/v2-oauth2-auth-code-flow)
- [React Router Guide](https://reactrouter.com/)
- [Express.js Docs](https://expressjs.com/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)

---

## 📝 License

This project is created for educational purposes.

---

## 🤝 Contributing

Feel free to open issues or submit pull requests for improvements!

---

**Last Updated:** April 18, 2026
**Version:** 1.0.0
