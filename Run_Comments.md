# Terminal 1 — backend (Express, port 5000)
cd backend; npm run dev

# Terminal 2 — AI service (FastAPI, port 8000)
cd ai-service; .venv\Scripts\python -m uvicorn main:app --reload --port 8000

# Terminal 3 — frontend (Vite, port 5173)
cd frontend; npm run dev