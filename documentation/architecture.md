# Architecture Overview

## Services

- `frontend/` — React + Vite + TypeScript + Tailwind UI.
- `backend/` — Node.js + Express REST API, Socket.IO, MongoDB/Mongoose integration (later phases).
- `ai-service/` — Python + FastAPI service for image assessment and forecasting (later phases).

## Data Flow

1. Donor submits food donation through the frontend.
2. Frontend calls the Node.js backend API.
3. Backend stores records in MongoDB Atlas and proxies AI tasks to the FastAPI service when needed.
4. Backend returns matching, assignment, and tracking data to the frontend.
5. Socket.IO provides real-time updates in later phases.

## Phase 1 Scope

This phase only initializes the monorepo and runnable service scaffolds. Database models, authentication, AI models, and full UI implementation begin in later approved phases.
