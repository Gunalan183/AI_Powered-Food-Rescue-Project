# AI-Powered Food Rescue and Smart Distribution System

> Complete Project Explanation — Architecture, Tech Stack, Portals, Features, Phases, and Setup Guide

---

## 1. What Is This Project?

**Problem:** Hotels, restaurants, marriage halls, events, canteens, and households throw away large amounts of edible food every day — while many people struggle to get even one proper meal. Today, food donation depends on phone calls, WhatsApp messages, and manual coordination. There is no central system that can check whether food is still safe, find the nearest NGO that needs it, assign a volunteer, and plan a pickup route — all before the food spoils.

**Solution:** This project is a full-stack web platform that connects four groups:

- **Food Donors** — people/organizations with surplus edible food
- **NGOs / Food Banks** — organizations that receive and distribute food
- **Volunteers** — people who physically transport food from donor to NGO
- **Administrators** — staff who verify NGOs, monitor the system, and view analytics

The platform uses **AI** to assess food condition from photos, **smart algorithms** to match donations with the right NGO and volunteer, **free open-source maps/routing** (OpenStreetMap + OSRM) for route planning, and **real-time notifications** so everyone stays updated.

**Goal:** Move surplus food to people in need quickly, efficiently, and responsibly — while reducing food wastage.

---

## 2. Tech Stack

### Frontend

| Technology | Purpose |
|---|---|
| React 19 + Vite | UI framework and fast dev/build tooling |
| TypeScript | Type-safe JavaScript |
| Tailwind CSS 4 | Styling (utility-first) |
| React Router DOM 7 | Client-side routing + role-protected routes |
| Axios | HTTP API client |
| Recharts | Charts and analytics graphs |
| Socket.IO Client | Real-time notifications |
| Lucide React | Icons |
| React Hot Toast | Toast notifications |

### Backend (Node.js API)

| Technology | Purpose |
|---|---|
| Node.js + Express 5 | REST API server |
| MongoDB + Mongoose 9 | Database and ODM |
| JWT (jsonwebtoken) | Authentication tokens |
| bcrypt | Password hashing |
| Socket.IO | Real-time events (notifications, tracking) |
| Multer | File upload handling |
| Cloudinary | Cloud image storage for food photos |
| express-validator | Input validation |
| helmet + express-rate-limit + CORS | Security hardening |
| Swagger UI (OpenAPI) | API documentation at `/api-docs` |

### AI / ML Service (Python)

| Technology | Purpose |
|---|---|
| Python + FastAPI | AI microservice (port 8000) |
| TensorFlow / Keras | CNN model for food condition classification |
| OpenCV | Image preprocessing |
| Scikit-learn | Demand & surplus forecasting (Random Forest) |
| NumPy / Pandas / Pillow | Data handling and image processing |
| uvicorn | ASGI server |

### Maps & Routing (100% free, no paid Google APIs)

| Technology | Purpose |
|---|---|
| OpenStreetMap | Free map tiles |
| OSRM (router.project-osrm.org) | Road distance, travel time, route coordinates |
| React Leaflet | Interactive maps in frontend |
| Haversine formula | Straight-line distance fallback |

### Database Models (13 collections)

`User`, `NGO`, `Volunteer`, `FoodDonation`, `DonationRequest`, `PickupAssignment`, `Delivery`, `Notification`, `FoodAssessment`, `DemandPrediction`, `SurplusPrediction`, `Feedback`, `ActivityLog`

---

## 3. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER (User)                            │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐   │
│   │         FRONTEND — React + Vite + TypeScript              │   │
│   │         http://localhost:5173                             │   │
│   │                                                          │   │
│   │   Landing Page · Login/Register · 4 Role Dashboards      │   │
│   │   Maps (Leaflet) · Charts (Recharts) · Socket.IO client  │   │
│   └───────────────┬───────────────────────┬──────────────────┘   │
└───────────────────┼───────────────────────┼──────────────────────┘
                    │ REST API (Axios)      │ WebSocket (Socket.IO)
                    ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│              BACKEND — Node.js + Express  (port 5000)            │
│                                                                  │
│   Auth (JWT) · Role Middleware · Validation · Rate Limiting      │
│   Donation/Request/Pickup/Volunteer controllers                  │
│   Matching Service (NGO + Volunteer scoring)                    │
│   Routing Service (OSRM + Haversine fallback)                   │
│   Cloudinary image storage · Notification service               │
└───────┬──────────────────────────────┬──────────────────────────┘
        │                              │
        ▼                              ▼
┌───────────────────┐      ┌───────────────────────────────────────┐
│   MongoDB Atlas   │      │   AI SERVICE — Python FastAPI         │
│   (cloud DB)      │      │   http://localhost:8000               │
│                   │      │                                       │
│ 13 collections    │      │  /predict/food-condition  (CNN image  │
│                   │◄────►│    assessment — TensorFlow)            │
│                   │      │  /forecast/demand        (sklearn)    │
│                   │      │  /forecast/surplus       (sklearn)    │
└───────────────────┘      └───────────────────────────────────────┘
        ▲
        │ images
┌───────┴────────┐
│  Cloudinary    │  (cloud image storage for food photos)
└────────────────┘
```

**How data flows:**

1. User interacts with React frontend.
2. Frontend calls the Express backend over REST (`/api/v1/...`) and listens on Socket.IO for live updates.
3. Backend reads/writes MongoDB Atlas, stores images in Cloudinary, and calls the Python AI service when a food photo needs assessment or a forecast is requested.
4. AI service returns structured JSON (prediction, confidence, priority, freshness score) back to the backend, which stores it and pushes results to the user.

---

## 4. Project Folder Structure

```
AI Powered Food Rescuse/
├── frontend/            # React + Vite + TypeScript + Tailwind UI
│   └── src/
│       ├── pages/       # donor/, ngo/, volunteer/, admin/, auth/, public/
│       ├── components/  # layout/, charts/, common/, maps/, notifications/
│       ├── services/    # api.ts (Axios), socket.ts (Socket.IO)
│       ├── context/     # AuthContext.tsx
│       └── routes/      # ProtectedRoute.tsx, nav.ts (role menus)
├── backend/             # Node.js + Express REST API
│   └── src/
│       ├── controllers/ # auth, donation, matching, pickup, volunteer...
│       ├── models/      # 13 Mongoose models
│       ├── routes/      # auth, donations, matching, requests, pickups,
│       │                # routing, forecasts, admin, ngos, volunteers,
│       │                # notifications, resources
│       ├── services/    # aiService, matchingService, volunteerService,
│       │                # routingService, forecastService
│       ├── middleware/  # auth, role, validation, upload, sanitize, errors
│       ├── config/      # db, env, cloudinary, osrm, openapi
│       └── scripts/     # seedUsers.js, seedVolunteers.js
├── ai-service/          # Python + FastAPI AI microservice
│   ├── main.py          # API endpoints
│   ├── predictor.py     # CNN model loading & prediction
│   ├── preprocessing.py # OpenCV image decode/stats
│   ├── forecasting.py   # demand/surplus forecasts
│   ├── scripts/         # train_food_condition.py (model training)
│   └── models/          # trained .keras model + labels.json + metrics.json
├── datasets/            # Food_Images, food-condition training data
├── documentation/       # architecture.md and other docs
├── package.json         # npm workspaces root (frontend + backend)
└── README.md
```

---

## 5. The Four Portals — Pages & Workflows

Every portal is protected by role-based routing (`ProtectedRoute` + `RoleRoute`). A donor literally cannot open `/admin` — the backend also re-checks roles on every API call, so protection exists on both sides.

### 5.1 Donor Portal

**Purpose:** Let anyone with surplus food post a donation in minutes, see AI feedback, and track the food until it's delivered.

**Pages (sidebar menu):**

| Page | Route | What it does |
|---|---|---|
| Dashboard | `/dashboard` | Overview stats, recent donations, quick actions |
| My Donations | `/my-donations` | List, search, filter, edit/cancel donations |
| Add Donation | `/add-donation` | Full donation form + photo upload + AI assessment |
| Track Orders | `/track-orders` | Live status timeline of each donation |
| NGO Directory | `/ngo-directory` | Browse verified NGOs near them |
| Volunteers | `/volunteers` | See volunteers involved in their deliveries |
| Notifications | `/notifications` | Match found, pickup started, delivered alerts |
| Analytics | `/analytics` | Personal donation charts |
| Settings | `/settings` | Profile management |

**Donor workflow:**

```
Register/Login
      │
      ▼
Add Donation form:
  food name · category · quantity · veg/non-veg
  prep date/time · storage condition · photo
  pickup address + GPS location
      │
      ▼
Photo ──► Cloudinary (storage)
      │
      ▼
AI Service assesses image
  → prediction (fresh-looking / visibly-deteriorated / uncertain)
  → confidence · priority · freshness score
  → "requires human verification" flag
      │
      ▼
Donation saved as "Pending Assessment / Available"
      │
      ▼
Matching engine scores nearby verified NGOs
  (distance + capacity + requirements + availability + time)
      │
      ▼
NGO accepts → volunteer assigned → OSRM route generated
      │
      ▼
Track Orders shows live status:
  Available → Matched → Volunteer Assigned → Pickup in Progress
  → Picked Up → Delivered → Completed
      │
      ▼
Notifications at every step (Socket.IO)
```

**Key rules:** expired/rejected donations can't be matched; donors can cancel while still eligible; donation history is kept for forecasting.

---

### 5.2 NGO / Food Bank Portal

**Purpose:** Let verified organizations discover nearby donations, accept the ones they can handle, and request pickup.

**Pages:**

| Page | Route | What it does |
|---|---|---|
| Dashboard | `/ngo` | Stats: pending requests, received food, capacity |
| Received Donations | `/ngo/received` | Food the NGO has accepted/received |
| Donation Requests | `/ngo/requests` | Incoming donation offers to accept/reject |
| Request Pickup | `/ngo/pickup` | Ask for a volunteer to collect accepted food |
| History | `/ngo/history` | Past donations & distribution records |
| My Profile | `/ngo/profile` | Org details, service area, capacity, requirements |
| Notifications | `/ngo/notifications` | New donation alerts, pickup updates |

**NGO workflow:**

```
Register with organization details
  (name, registration number, address, service radius,
   food requirements, receiving capacity, documents)
      │
      ▼
⏸ WAITING FOR ADMIN VERIFICATION  ◄── only verified NGOs appear in matching
      │
      ▼
Dashboard shows nearby "Available" donations scored by the matcher
      │
      ▼
Accept or reject each request
      │
      ▼
Request Pickup → system ranks available volunteers
  (distance + vehicle + availability + workload)
      │
      ▼
Track volunteer → confirm food received → update distribution records
```

**Important:** an NGO that is unverified, inactive, full, or can't accept the food category is automatically excluded from matching results.

---

### 5.3 Volunteer Portal

**Purpose:** Connect people willing to transport food with pickup tasks, with route guidance.

**Pages:**

| Page | Route | What it does |
|---|---|---|
| Dashboard | `/volunteer` | Availability toggle, active tasks, stats |
| My Tasks | `/volunteer/tasks` | Assigned pickups with status actions |
| My Routes | `/volunteer/routes` | Map with donor → NGO route (OSRM polyline) |
| History | `/volunteer/history` | Completed tasks |
| Profile | `/volunteer/profile` | Vehicle type, contact info |
| Notifications | `/volunteer/notifications` | New assignments, status reminders |

**Volunteer workflow:**

```
Register → set availability (Available / Busy / Offline)
      │
      ▼
Matching engine ranks volunteers per pickup:
  distance to donor + vehicle type + availability + current workload
      │
      ▼
Assigned task appears in "My Tasks"
      │
      ▼
Task status flow:
  Assigned → Accepted → Going to Pickup → Arrived at Pickup
  → Food Collected → Going to NGO → Delivered → Completed
      │
      ▼
"My Routes" opens a Leaflet map showing:
  donor marker → NGO marker → road route polyline
  (distance + ETA from OSRM, Haversine fallback)
      │
      ▼
Upload pickup/delivery proof → task history updated
```

**Rules:** one volunteer can't receive conflicting assignments; admin can reassign; location sharing is only for active tasks with permission.

---

### 5.4 Admin Portal

**Purpose:** Full oversight — verify organizations, monitor every donation and pickup, watch AI results, and view analytics.

**Pages:**

| Page | Route | What it does |
|---|---|---|
| Dashboard | `/admin` | Live system statistics |
| User Management | `/admin/users` | All users, roles, activate/deactivate |
| NGO Verification | `/admin/ngo-verification` | Approve/reject NGO registrations + documents |
| Volunteer Management | `/admin/volunteers` | Volunteer list, workload, reassignment |
| Donation Management | `/admin/donations` | Every donation, any status |
| Pickup Monitoring | `/admin/pickups` | Active pickups, delays, reassign |
| AI Assessments | `/admin/assessments` | Model predictions, confidence, flags |
| Demand Analytics | `/admin/analytics` | Demand forecast charts |
| Surplus Analytics | `/admin/analytics` | Surplus forecast charts |
| Reports | `/admin/reports` | System reports & exports |
| Feedback | `/admin/feedback` | User feedback moderation |
| System Settings | `/admin/settings` | Categories, config, activity logs |

**Admin dashboard statistics (all from real DB records):**

Total users · donors · NGOs · verified NGOs · volunteers · donations · available donations · completed donations · active pickups · pending requests · total food rescued (kg)

**Charts:** monthly donations, food-category distribution, completion trends, NGO performance, volunteer activity, demand trends, surplus forecasts.

**Admin workflow:**

```
Login (admin role only)
      │
      ▼
Dashboard: live counters + charts update from MongoDB
      │
      ├──► Verify new NGO registrations (approve → NGO becomes matchable)
      ├──► Monitor donations stuck in a status → intervene/reassign
      ├──► Review AI assessments (model output + human-verification flag)
      ├──► View demand/surplus forecasts to plan collection drives
      └──► Manage users, categories, feedback, reports, settings
```

---

## 6. End-to-End Donation Lifecycle

The complete journey of one food donation across all four portals:

```
 DONOR                SYSTEM                    NGO              VOLUNTEER          ADMIN
   │                    │                        │                  │                 │
   │ 1. Post donation   │                        │                  │                 │
   │  + photo           │                        │                  │                 │
   │───────────────────►│                        │                  │                 │
   │                    │ 2. Store image (Cloudinary)              │                 │
   │                    │ 3. AI food-condition assessment          │                 │
   │                    │    (FastAPI → TensorFlow CNN)            │                 │
   │                    │                        │                  │                 │
   │                    │ 4. Score & rank nearby verified NGOs      │                 │
   │                    │    (distance/capacity/requirements/      │                 │
   │                    │     availability/time → 0–100 score)     │                 │
   │                    │                        │                  │                 │
   │                    │ 5. Notify NGOs ────────►│                  │                 │
   │                    │                        │ 6. Accept / Reject               │
   │                    │                        │─────────────────►│                │
   │                    │                        │                  │                 │
   │                    │ 7. Rank volunteers ──────────────────────►│                │
   │                    │    (distance/vehicle/availability/        │                │
   │                    │     workload)                             │                │
   │                    │                        │                  │ 8. Pick up food│
   │                    │                        │                  │    (OSRM route) │
   │                    │                        │                  │────┐           │
   │                    │                        │ 9. Deliver &     │    │           │
   │                    │                        │    confirm receipt                 │
   │                    │                        │◄───┘           │                 │
   │                    │                        │                  │                 │
   │ 10. Track Orders ◄──│ 11. Status = Completed│                  │                 │
   │     (live updates)  │                        │                  │                 │
   │                    │ 12. Dashboard stats & forecasts update     │                 │
   │                    │──────────────────────────────────────────►│                │
```

**Donation statuses:** `Pending Assessment → Available → Matched → Accepted → Volunteer Assigned → Pickup in Progress → Picked Up → Delivered → Completed` (plus `Cancelled`, `Expired`, `Rejected`).

---

## 7. AI & Smart Features

### 7.1 Food Condition Assessment (Computer Vision)

- Donor uploads a food photo → backend forwards it to FastAPI.
- OpenCV decodes/preprocesses the image; a trained **TensorFlow/Keras CNN** classifies it.
- Classes: `fresh_looking`, `visibly_deteriorated`, `uncertain`.
- Response includes: prediction, confidence score, priority (`critical`/`high`/`medium`), freshness score (0–100), and `requiresHumanVerification: true`.
- **Honesty rule:** if no trained model is loaded, the service runs in clearly labelled **demo mode** and returns `uncertain` — it never fabricates a prediction. Trained model + metrics live in `ai-service/models/` (`food_condition_model.keras`, `labels.json`, `metrics.json`), trained via `ai-service/scripts/train_food_condition.py` on the datasets in `datasets/`.
- The AI result is a *visual screening only* — food safety is always verified by a human.

### 7.2 Smart NGO Matching

Weighted scoring algorithm (weights configurable in `backend/.env`):

```
Match Score = w1·Distance + w2·Capacity + w3·Requirement
            + w4·Availability + w5·Time-remaining   (normalized 0–100)
```

Default weights: distance 0.30, capacity 0.20, requirement 0.15, availability 0.15, time 0.20.

Hard exclusions: unverified NGOs, inactive NGOs, zero capacity, incompatible food category.

### 7.3 Volunteer Assignment

```
Volunteer Score = w1·Distance-to-donor + w2·Vehicle-suitability
                + w3·Availability + w4·Current-workload
```

Default weights: distance 0.40, vehicle 0.25, availability 0.20, workload 0.15. Conflicting assignments are blocked; admins can reassign.

### 7.4 Route Planning (Free Stack)

- **OSRM** (`router.project-osrm.org`, configurable via `OSRM_BASE_URL`) returns real road distance, ETA, and route coordinates for the polyline.
- **Haversine** formula gives straight-line distance as fallback when OSRM is unreachable.
- Frontend renders donor/NGO/volunteer markers + route line on **React Leaflet** (OpenStreetMap tiles). Straight-line vs road distance is always distinguished.

### 7.5 Demand & Surplus Forecasting

- Python service endpoints: `POST /forecast/demand`, `POST /forecast/surplus`.
- Scikit-learn regression models trained on historical `{date, category, quantity}` records from MongoDB.
- Powers the admin Demand/Surplus Analytics charts.

### 7.6 Real-Time Notifications

Socket.IO pushes events to the right user's dashboard: new donation, match found, accepted, volunteer assigned, pickup started, food collected, delivered, completed, cancelled. Notifications have read/unread status.

---

## 8. Implementation Phases

The project was built phase-by-phase following a master development plan. Status of each phase:

| Phase | Scope | Status |
|---|---|---|
| **1** | Monorepo init: frontend/backend/ai-service scaffolds, env templates, npm workspaces | ✅ Done |
| **2** | UI/UX: landing page, public pages, auth pages, all 4 role dashboards, design system | ✅ Done |
| **3** | Database: MongoDB Atlas connection, 13 Mongoose models, controllers, routes, middleware | ✅ Done |
| **4** | Authentication: register, login, JWT, bcrypt, role-based protection, password reset, seed accounts | ✅ Done |
| **5** | Food donation management: create/edit/cancel, statuses, history, search, filters, Cloudinary uploads | ✅ Done |
| **6** | AI food-condition assessment: FastAPI service, OpenCV preprocessing, CNN training script, model saved, demo mode | ✅ Done |
| **7** | Smart NGO matching: weighted scoring, capacity/requirement checks, ranked results | ✅ Done |
| **8** | Volunteer assignment: ranking, task statuses, conflict prevention, admin reassignment | ✅ Done |
| **9** | Free maps & routing: Leaflet maps, OSRM road routes, Haversine fallback, configurable base URL | ✅ Done |
| **10** | Forecasting: demand & surplus models (scikit-learn), forecast APIs, analytics charts | ✅ Done |
| **11** | Real-time: Socket.IO notifications, notification center, read/unread status | ✅ Done |
| **12** | Admin dashboard: live DB-driven stats, charts, all 12 admin modules | ✅ Done |
| **13** | Testing & security: validation, sanitization, rate limiting, helmet, CORS, OpenAPI/Swagger docs, backend tests (`npm test` in backend) | ✅ Done |
| **14** | Final integration & deployment: Vercel (frontend), Render (backend + AI), MongoDB Atlas, Cloudinary, production env config | 🔄 Configured — deploy with your own accounts |

---

## 9. How to Run on a New PC

### 9.1 Prerequisites

Install these first:

| Software | Version | Download |
|---|---|---|
| Node.js | 20+ (developed on 26) | https://nodejs.org |
| Python | 3.11+ | https://python.org |
| Git | latest | https://git-scm.com |
| MongoDB Atlas account | free tier | https://mongodb.com/atlas (or reuse existing `MONGO_URI`) |
| Cloudinary account | free tier | https://cloudinary.com (for image uploads) |

### 9.2 Step-by-Step Setup

```powershell
# 1. Clone the repository
git clone <your-repo-url>
cd "AI Powered Food Rescuse"

# 2. Install frontend + backend dependencies (npm workspaces)
npm install

# 3. Create environment files
Copy-Item frontend\.env.example frontend\.env
Copy-Item backend\.env.example backend\.env
Copy-Item ai-service\.env.example ai-service\.env
```

**4. Fill in `backend/.env`:**

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/food-rescue
JWT_SECRET=<long-random-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-key>
CLOUDINARY_API_SECRET=<your-secret>
AI_SERVICE_URL=http://localhost:8000
OSRM_BASE_URL=https://router.project-osrm.org
```

`frontend/.env` and `ai-service/.env` already have working localhost defaults — no secrets needed there.

**5. Set up the AI service (Python):**

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**6. Seed test accounts** (after MongoDB is reachable):

```powershell
cd ..
npm run seed --workspace backend
```

### 9.3 Running the Project — 3 Terminals

```powershell
# Terminal 1 — Backend API  →  http://localhost:5000
cd backend
npm run dev

# Terminal 2 — AI Service   →  http://localhost:8000
cd ai-service
.\.venv\Scripts\python -m uvicorn main:app --reload --port 8000

# Terminal 3 — Frontend     →  http://localhost:5173
cd frontend
npm run dev
```

Or from the project root: `npm run dev:backend` and `npm run dev:frontend` (AI service must be started separately as above).

### 9.4 Verify Everything Works

```powershell
# Backend health
Invoke-RestMethod http://localhost:5000/health
Invoke-RestMethod http://localhost:5000/api/status

# AI service health (shows demo_mode / model_available)
Invoke-RestMethod http://localhost:8000/health

# API docs (Swagger)
# open http://localhost:5000/api-docs
```

### 9.5 Test Accounts (Development Only)

| Role | Email | Password |
|---|---|---|
| Donor | `donor@foodrescue.org` | `DevOnly@12345` |
| NGO | `ngo@foodrescue.org` | `DevOnly@12345` |
| Volunteer | `volunteer@foodrescue.org` | `DevOnly@12345` |
| Admin | `admin@foodrescue.org` | `DevOnly@12345` |

> Override the seed password with `SEED_USER_PASSWORD` env var. Never use these credentials in production. (Additional dev credentials are noted in `Admin_Details.md`.)

### 9.6 Retraining the AI Model (optional)

```powershell
cd ai-service
.\.venv\Scripts\python scripts\train_food_condition.py
```

Uses datasets in `datasets/` (Food_Images / food-condition). Set `DEMO_MODE=false` in `ai-service/.env` once a trained model exists — until then the service honestly reports `uncertain` in demo mode.

### 9.7 Quick Troubleshooting

| Problem | Fix |
|---|---|
| Backend won't connect | Check `MONGO_URI` in `backend/.env` — IP whitelist your current IP in MongoDB Atlas → Network Access |
| AI service errors | Make sure the `.venv` is activated and `pip install -r requirements.txt` completed (TensorFlow is large, first install is slow) |
| Images fail to upload | Verify Cloudinary keys in `backend/.env` |
| Maps show no route | OSRM public server may be down — the app falls back to Haversine distance automatically |
| Port already in use | Change `PORT` in `backend/.env` / `AI_SERVICE_PORT` in `ai-service/.env` |

---

## 10. API Overview

Base URL: `http://localhost:5000/api/v1` · Swagger docs: `/api-docs`

| Group | Endpoints |
|---|---|
| Auth | register, login, logout, profile, password reset |
| Donations | CRUD, status updates, history, search/filter |
| Matching | NGO matching, volunteer matching |
| Requests | donation requests (accept/reject) |
| Pickups | assignment lifecycle, status updates, proof upload |
| Routing | route calculation (OSRM + fallback) |
| Forecasts | demand & surplus predictions |
| Admin | stats, user/NGO/volunteer/donation management |
| NGOs / Volunteers | role-specific resources |
| Notifications | list, mark read |

AI service: `http://localhost:8000` → `/predict/food-condition`, `/predict/food-condition/url`, `/forecast/demand`, `/forecast/surplus`, `/health`, `/docs`

---

## 11. Design & Security Notes

- **UI:** clean white/soft-gray theme, green primary `#16A34A`, rounded cards, responsive layouts, consistent sidebar navigation per role.
- **Security:** bcrypt password hashing, JWT auth, role middleware on every protected route, input sanitization, express-validator, helmet headers, rate limiting, CORS restricted to `CLIENT_URL`, file type/size limits, secrets only in server-side `.env` (never in `VITE_*` frontend vars).
- **Honesty in AI:** demo mode is clearly labelled; the system never claims image classification proves food safety; all dashboard numbers come from real database records.
