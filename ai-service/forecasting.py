"""Food demand / surplus forecasting.

Two honest modes:

- ``model``    — enough history exists: a RandomForestRegressor is trained per
  target (overall + per category) on day-level features and evaluated on a
  held-out tail of the series. Real metrics are returned.
- ``baseline`` — insufficient history: a trailing moving average is used and
  the response is explicitly flagged ``sampleData: true`` with
  ``modelType: 'baseline-moving-average'``. No accuracy is claimed.
"""

import math
from collections import defaultdict
from datetime import date, timedelta

import numpy as np
import pandas as pd
from pydantic import BaseModel

MIN_DAYS_WITH_DATA = 14
MIN_RECORDS = 20
HORIZON_DEFAULT = 7
HORIZON_MAX = 30


class ForecastRequest(BaseModel):
    series: list[dict]  # [{date: 'YYYY-MM-DD', category: str, quantity: float}]
    horizon_days: int = HORIZON_DEFAULT


def _parse_series(raw: list[dict]) -> pd.DataFrame:
    rows = []
    for r in raw:
        try:
            d = pd.to_datetime(r['date']).date()
            qty = float(r.get('quantity') or 0)
        except (KeyError, TypeError, ValueError):
            continue
        if qty < 0:
            continue
        rows.append({
            'date': d,
            'category': str(r.get('category') or 'other'),
            'quantity': qty,
        })
    if not rows:
        return pd.DataFrame(columns=['date', 'category', 'quantity'])
    df = pd.DataFrame(rows)
    return df.groupby(['date', 'category'], as_index=False)['quantity'].sum()


def _daily_totals(df: pd.DataFrame) -> pd.Series:
    """Total quantity per calendar day (missing days = 0)."""
    if df.empty:
        return pd.Series(dtype=float)
    daily = df.groupby('date')['quantity'].sum()
    full_idx = pd.date_range(daily.index.min(), daily.index.max(), freq='D').date
    return daily.reindex(full_idx, fill_value=0).astype(float)


def _features(day: date, categories: list[str], cat: str | None) -> list[float]:
    dow = day.weekday()
    month = day.month
    feats = [
        dow,
        math.sin(2 * math.pi * dow / 7),
        math.cos(2 * math.pi * dow / 7),
        month,
        math.sin(2 * math.pi * month / 12),
        math.cos(2 * math.pi * month / 12),
        (day - date(2020, 1, 1)).days / 365.0,
    ]
    if cat is not None:
        feats += [1.0 if c == cat else 0.0 for c in categories]
    return feats


def _build_xy(df: pd.DataFrame, cat: str | None, categories: list[str]):
    target = _daily_totals(df if cat is None else df[df['category'] == cat])
    if len(target) < 3:
        return None
    X = np.array([_features(d, categories, cat) for d in target.index])
    y = target.values.astype(float)
    return X, y, target.index


def _baseline_predict(values: np.ndarray, horizon: int) -> list[float]:
    window = values[-7:] if len(values) >= 7 else values
    mean = float(np.mean(window)) if len(window) else 0.0
    return [round(mean, 2)] * horizon


def _model_predict(X, y, horizon, last_date, categories, cat):
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.metrics import mean_absolute_error, r2_score

    n = len(y)
    split = max(1, int(n * 0.8))
    X_train, y_train = X[:split], y[:split]
    X_val, y_val = X[split:], y[split:]

    model = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)

    metrics = {}
    if len(y_val) >= 3:
        pred_val = model.predict(X_val)
        metrics = {
            'val_mae': round(float(mean_absolute_error(y_val, pred_val)), 3),
            'val_r2': round(float(r2_score(y_val, pred_val)), 3),
        }

    future_X = np.array([
        _features(last_date + timedelta(days=i + 1), categories, cat)
        for i in range(horizon)
    ])
    preds = np.maximum(model.predict(future_X), 0)
    return [round(float(p), 2) for p in preds], metrics


def _forecast_target(df: pd.DataFrame, cat: str | None, categories: list[str], horizon: int):
    """Returns (predictions list, mode info) for one target."""
    built = _build_xy(df, cat, categories)
    days_with_data = int((df['date'].nunique() if not df.empty else 0))
    enough = days_with_data >= MIN_DAYS_WITH_DATA and len(df) >= MIN_RECORDS

    if not enough or built is None:
        # Baseline mode — honest moving average, flagged as non-ML.
        target = _daily_totals(df if cat is None else df[df['category'] == cat])
        preds = _baseline_predict(target.values, horizon) if len(target) else [0.0] * horizon
        return preds, {
            'mode': 'baseline',
            'modelType': 'baseline-moving-average',
            'metrics': None,
            'daysWithData': days_with_data,
            'records': int(len(df)),
        }

    X, y, dates = built
    preds, metrics = _model_predict(X, y, horizon, dates[-1], categories, cat)
    return preds, {
        'mode': 'model',
        'modelType': 'random-forest',
        'metrics': metrics,
        'daysWithData': days_with_data,
        'records': int(len(df)),
    }


def run_forecast(req: ForecastRequest) -> dict:
    df = _parse_series(req.series)
    horizon = max(1, min(HORIZON_DEFAULT if req.horizon_days is None else req.horizon_days, HORIZON_MAX))

    categories = sorted(df['category'].unique().tolist()) if not df.empty else []
    start = (date.today() + timedelta(days=1)).isoformat()

    if df.empty:
        return {
            'mode': 'empty',
            'modelType': None,
            'sampleData': True,
            'message': 'No historical records supplied — nothing to forecast.',
            'predictions': [],
            'horizonDays': horizon,
            'startDate': start,
        }

    predictions = []
    modes = []

    # Overall daily total.
    overall, info = _forecast_target(df, None, categories, horizon)
    modes.append(info)
    for i, v in enumerate(overall):
        predictions.append({
            'date': (date.today() + timedelta(days=i + 1)).isoformat(),
            'category': 'all',
            'quantity': v,
        })

    # Per-category forecasts (top categories only, to bound compute).
    cat_totals = df.groupby('category')['quantity'].sum().sort_values(ascending=False)
    top_cats = cat_totals.head(8).index.tolist()
    for cat in top_cats:
        preds, info = _forecast_target(df, cat, categories, horizon)
        modes.append(info)
        for i, v in enumerate(preds):
            predictions.append({
                'date': (date.today() + timedelta(days=i + 1)).isoformat(),
                'category': cat,
                'quantity': v,
            })

    any_model = any(m['mode'] == 'model' for m in modes)
    worst_r2 = min(
        (m['metrics']['val_r2'] for m in modes if m.get('metrics') and 'val_r2' in m['metrics']),
        default=None,
    )

    return {
        'mode': 'model' if any_model else 'baseline',
        'modelType': 'random-forest' if any_model else 'baseline-moving-average',
        'sampleData': not any_model,
        'message': (
            'Forecasts produced by a trained RandomForest model.'
            if any_model else
            f'Insufficient history ({modes[0]["daysWithData"]} days, {modes[0]["records"]} records; '
            f'need >={MIN_DAYS_WITH_DATA} days and >={MIN_RECORDS} records). '
            'Showing a trailing moving-average baseline — not a trained model.'
        ),
        'horizonDays': horizon,
        'startDate': start,
        'validationR2': worst_r2,
        'targetInfo': modes[0],
        'predictions': predictions,
    }
