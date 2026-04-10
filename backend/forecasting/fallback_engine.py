from __future__ import annotations

import json
import logging
from pathlib import Path

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)

HORIZON = 90
FALLBACK_PATH = Path(__file__).parent / "fallback_forecasts.json"


def _generate_synthetic_forecast(data: np.ndarray) -> dict:
    """Generate a simple statistical forecast as fallback when TimesFM is unavailable."""
    rng = np.random.default_rng(42)
    last_30 = data[-30:]
    mean_val = last_30.mean()
    std_val = last_30.std()
    trend = (data[-1] - data[-30]) / 30

    forecast = []
    for i in range(HORIZON):
        val = mean_val + trend * i + rng.normal(0, std_val * 0.3)
        forecast.append(max(val, 10.0))

    pf = np.array(forecast)
    noise_band = std_val * np.linspace(0.5, 1.5, HORIZON)

    return {
        "point_forecast": pf.tolist(),
        "p10": (pf - 1.28 * noise_band).clip(min=0).tolist(),
        "p50": pf.tolist(),
        "p90": (pf + 1.28 * noise_band).tolist(),
        "mean": pf.tolist(),
    }


def get_fallback_forecasts(scenarios: dict) -> dict:
    """Try loading pre-baked JSON, otherwise generate statistical fallbacks."""
    if FALLBACK_PATH.exists():
        try:
            with open(FALLBACK_PATH) as f:
                cached = json.load(f)
            if all(k in cached for k in scenarios):
                for forecast in cached.values():
                    forecast.setdefault("source", "fallback_json")
                logger.info("Loaded pre-baked fallback forecasts from JSON.")
                return cached
        except Exception as e:
            logger.warning(f"Failed to load fallback JSON: {e}")

    logger.info("Generating statistical fallback forecasts...")
    cache = {}
    for name, (data, dates) in scenarios.items():
        raw = _generate_synthetic_forecast(data)
        forecast_dates = pd.date_range(
            dates[-1] + pd.Timedelta(days=1), periods=HORIZON, freq="D"
        )
        pf = np.array(raw["point_forecast"])
        p10 = np.array(raw["p10"])
        p90 = np.array(raw["p90"])

        cache[name] = {
            "historical": data.tolist(),
            "point_forecast": raw["point_forecast"],
            "p10": raw["p10"],
            "p50": raw["p50"],
            "p90": raw["p90"],
            "mean": raw["mean"],
            "dates_historical": [d.strftime("%Y-%m-%d") for d in dates],
            "dates_forecast": [d.strftime("%Y-%m-%d") for d in forecast_dates],
            "total_revenue": float(pf.sum()),
            "best_case_total": float(p90.sum()),
            "worst_case_total": float(p10.sum()),
            "peak_daily": float(pf.max()),
            "risk_score": float(np.mean((p90 - p10) / (pf + 1e-6))),
            "source": "statistical_fallback",
        }

    # Save for next time
    try:
        with open(FALLBACK_PATH, "w") as f:
            json.dump(cache, f)
        logger.info("Saved fallback forecasts to JSON for future use.")
    except Exception as e:
        logger.warning(f"Could not save fallback JSON: {e}")

    return cache
