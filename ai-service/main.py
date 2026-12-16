import os
import urllib.request
from datetime import datetime, timezone

import cv2
import numpy as np
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from predictor import is_model_available, predict_condition
from preprocessing import decode_image, image_stats
from forecasting import ForecastRequest, run_forecast

load_dotenv()

app = FastAPI(title="Food Rescue AI Service", version="0.2.0")

allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:5000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEMO_MODE = os.getenv("DEMO_MODE", "true").lower() == "true"
MAX_URL_BYTES = 10 * 1024 * 1024


def _demo_mode() -> bool:
    # Demo mode is on when explicitly enabled OR no trained model exists.
    return DEMO_MODE or not is_model_available()


def _fetch_image_url(url: str) -> bytes:
    if not url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="image_url must be http(s)")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "food-rescue-ai/0.2"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = resp.read(MAX_URL_BYTES + 1)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Could not fetch image_url: {exc}") from exc
    if len(data) > MAX_URL_BYTES:
        raise HTTPException(status_code=400, detail="Image exceeds 10MB limit")
    return data


def _priority_for(prediction: str, confidence: float | None) -> str:
    if prediction == 'visibly_deteriorated':
        return 'critical' if (confidence or 0) >= 0.8 else 'high'
    if prediction == 'uncertain':
        return 'high'
    return 'medium'


def _freshness_score(prediction: str, confidence: float | None) -> int:
    if confidence is None:
        return 50
    if prediction == 'fresh_looking':
        return round(confidence * 100)
    if prediction == 'visibly_deteriorated':
        return round((1 - confidence) * 100)
    return 50


def _assess_bytes(data: bytes) -> dict:
    try:
        img = decode_image(data)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    stats = image_stats(img)
    demo = _demo_mode()

    result = predict_condition(img) if not demo else None

    if result is None:
        # Honest demo/uncertain response — no fabricated prediction.
        return {
            "demo_mode": True,
            "prediction": "uncertain",
            "confidence": None,
            "priority": "high",
            "freshness_score": 50,
            "requiresHumanVerification": True,
            "message": (
                "Demo mode: no trained model is loaded. Visual screening is "
                "not a food safety determination and requires human verification."
            ),
            "image_stats": stats,
        }

    prediction = result["prediction"]
    confidence = result["confidence"]
    return {
        "demo_mode": False,
        "prediction": prediction,
        "confidence": confidence,
        "priority": _priority_for(prediction, confidence),
        "freshness_score": _freshness_score(prediction, confidence),
        "requiresHumanVerification": True,
        "message": (
            "Visual screening completed. Food safety must be verified separately "
            "by a human before donation."
        ),
        "image_stats": stats,
        "all_scores": result.get("all_scores"),
        "model_version": result.get("model_version"),
    }


class ImageUrlRequest(BaseModel):
    image_url: str


@app.post("/predict/food-condition")
async def predict_food_condition_file(file: UploadFile = File(...)):
    """Assess a food image uploaded as multipart `file`."""
    data = await file.read(MAX_URL_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Empty image payload")
    return _assess_bytes(data)


@app.post("/predict/food-condition/url")
async def predict_food_condition_url(request: ImageUrlRequest):
    """Assess a food image referenced by a public http(s) `image_url`."""
    return _assess_bytes(_fetch_image_url(request.image_url))


@app.post("/forecast/demand")
def forecast_demand(request: ForecastRequest):
    """Forecast food demand from historical [{date, category, quantity}] records."""
    return run_forecast(request)


@app.post("/forecast/surplus")
def forecast_surplus(request: ForecastRequest):
    """Forecast food surplus from historical [{date, category, quantity}] records."""
    return run_forecast(request)


class LegacyPredictRequest(BaseModel):
    image_url: str | None = None
    metadata: dict | None = None


@app.post("/predict")
def predict(request: LegacyPredictRequest):
    return {
        "demo_mode": _demo_mode(),
        "prediction": "uncertain",
        "confidence": None,
        "priority": "Review required",
        "requiresHumanVerification": True,
        "message": "Use /predict/food-condition for image assessment.",
        "received": {"image_url": request.image_url, "metadata": request.metadata},
    }


@app.get("/health")
def health():
    return {
        "service": "food-rescue-ai-service",
        "status": "ok",
        "demo_mode": _demo_mode(),
        "model_available": is_model_available(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/")
def root():
    return {"service": "food-rescue-ai-service", "docs": "/docs"}
