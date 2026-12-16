# AI-Powered Food Rescue and Smart Distribution System

A full-stack platform connecting food donors, NGOs/food banks, volunteers, and administrators to reduce food waste and deliver surplus food to people in need.

## Repository Structure

```text
.
├── frontend/        # React + Vite + TypeScript + Tailwind CSS
├── backend/         # Node.js + Express REST API
├── ai-service/      # Python + FastAPI AI service
├── datasets/        # Training/evaluation datasets
├── documentation/   # Architecture and project docs
├── package.json     # npm workspaces root
└── README.md
```

## Prerequisites

- Node.js 20+ (developed with Node 26)
- npm 10+
- Python 3.14+
- Git

## Phase 1 Setup — Windows PowerShell

From the project root:

```powershell
# Install frontend/backend workspace dependencies
npm install

# Create frontend environment file
Copy-Item frontend\.env.example frontend\.env

# Create backend environment file
Copy-Item backend\.env.example backend\.env

# Create AI service environment file
Copy-Item ai-service\.env.example ai-service\.env
```

### Run Frontend

```powershell
npm run dev:frontend
```

Default URL: `http://localhost:5173`

### Run Backend

```powershell
npm run dev:backend
```

Health check:

```powershell
Invoke-RestMethod http://localhost:5000/health
Invoke-RestMethod http://localhost:5000/api/status
```

### Run AI Service

```powershell
cd ai-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Health check:

```powershell
Invoke-RestMethod http://localhost:8000/health
```

## Environment Variables

- `frontend/.env` — public frontend variables only (`VITE_*`). Never put secrets here.
- `backend/.env` — server-side secrets: MongoDB URI, JWT secret, Cloudinary keys, OSRM base URL.
- `ai-service/.env` — AI service configuration: model path, port, CORS origins, demo mode.

## Test Accounts (Development)

Seed the four role accounts against your configured `MONGO_URI`:

```powershell
npm run seed --workspace backend
```

| Role      | Email                      |
| --------- | -------------------------- |
| Donor     | donor@foodrescue.org       |
| NGO       | ngo@foodrescue.org         |
| Volunteer | volunteer@foodrescue.org   |
| Admin     | admin@foodrescue.org       |

Default seed password: `DevOnly@12345` (override with `SEED_USER_PASSWORD`). Development only — never use in production.

## Phase Scope

Phase 1–4 provide the monorepo, runnable scaffolds, environment templates, database models/connection, and JWT authentication with role-based route protection. Donation workflows, AI models, matching algorithms, and real-time features begin in later approved phases.
