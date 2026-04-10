from __future__ import annotations

import logging
import numpy as np
import pandas as pd

from forecasting.data_generator import generate_all_scenarios

logger = logging.getLogger(__name__)

HORIZON = 90

_model = None
_forecast_cache: dict | None = None


def _try_load_timesfm():
    """Attempt to import and load the TimesFM 2.5 model. Returns None on failure."""
    try:
        import torch
        import timesfm

        torch.set_float32_matmul_precision("high")
        logger.info("Loading TimesFM 2.5 model...")
        model = timesfm.TimesFM_2p5_200M_torch.from_pretrained(
            "google/timesfm-2.5-200m-pytorch"
        )
        model.compile(
            timesfm.ForecastConfig(
                max_context=512,
                max_horizon=128,
                normalize_inputs=True,
                use_continuous_quantile_head=True,
                force_flip_invariance=True,
                infer_is_positive=True,
                fix_quantile_crossing=True,
            )
        )
        logger.info("TimesFM loaded. Running warm-up inference...")
        _ = model.forecast(horizon=12, inputs=[np.ones(100)])
        logger.info("Warm-up complete.")
        return model
    except Exception as e:
        logger.warning(f"TimesFM failed to load: {e}. Will use fallback forecasts.")
        return None


def _run_forecast(model, data: np.ndarray) -> dict:
    """Run TimesFM forecast on a single series."""
    point, quantile = model.forecast(horizon=HORIZON, inputs=[data])
    return {
        "point_forecast": point[0].tolist(),
        "p10": quantile[0, :, 1].tolist(),
        "p50": quantile[0, :, 5].tolist(),
        "p90": quantile[0, :, 9].tolist(),
        "mean": quantile[0, :, 0].tolist(),
    }


def _build_forecast_entry(
    data: np.ndarray,
    dates: pd.DatetimeIndex,
    raw_forecast: dict,
    source: str,
) -> dict:
    """Build a complete forecast data dict with metadata."""
    forecast_dates = pd.date_range(
        dates[-1] + pd.Timedelta(days=1), periods=HORIZON, freq="D"
    )
    pf = np.array(raw_forecast["point_forecast"])
    p10 = np.array(raw_forecast["p10"])
    p90 = np.array(raw_forecast["p90"])

    return {
        "historical": data.tolist(),
        "point_forecast": raw_forecast["point_forecast"],
        "p10": raw_forecast["p10"],
        "p50": raw_forecast["p50"],
        "p90": raw_forecast["p90"],
        "mean": raw_forecast["mean"],
        "dates_historical": [d.strftime("%Y-%m-%d") for d in dates],
        "dates_forecast": [d.strftime("%Y-%m-%d") for d in forecast_dates],
        "total_revenue": float(pf.sum()),
        "best_case_total": float(p90.sum()),
        "worst_case_total": float(p10.sum()),
        "peak_daily": float(pf.max()),
        "risk_score": float(np.mean((p90 - p10) / (pf + 1e-6))),
        "source": source,
    }


def precompute_forecasts() -> dict:
    """Load model, generate data, run forecasts for all 3 scenarios. Falls back to JSON."""
    global _model, _forecast_cache

    if _forecast_cache is not None:
        return _forecast_cache

    scenarios = generate_all_scenarios()
    _model = _try_load_timesfm()

    if _model is not None:
        logger.info("Running TimesFM forecasts for 3 scenarios...")
        cache = {}
        for name, (data, dates) in scenarios.items():
            raw = _run_forecast(_model, data)
            cache[name] = _build_forecast_entry(
                data,
                dates,
                raw,
                source="timesfm_live",
            )
        _forecast_cache = cache
        logger.info("TimesFM forecasts cached successfully.")
        return _forecast_cache

    # Fallback
    logger.info("Loading fallback forecasts...")
    from forecasting.fallback_engine import get_fallback_forecasts
    _forecast_cache = get_fallback_forecasts(scenarios)
    return _forecast_cache


def get_forecast_cache() -> dict:
    if _forecast_cache is None:
        return precompute_forecasts()
    return _forecast_cache
