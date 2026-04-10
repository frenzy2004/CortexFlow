from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from models.schemas import ForecastQuality

HORIZON = 90


@dataclass(frozen=True)
class SeriesBundle:
    values: np.ndarray
    dates: pd.DatetimeIndex
    metric: str
    source_label: str


def _project_series(
    base_values: np.ndarray,
    *,
    growth_start: float,
    growth_end: float,
    volatility: float,
    seed: int,
) -> np.ndarray:
    rng = np.random.default_rng(seed)
    growth_curve = np.linspace(growth_start, growth_end, len(base_values))
    projected = base_values * growth_curve
    noise = rng.normal(0, max(projected.mean() * volatility, 1.0), len(base_values))
    return np.maximum(projected + noise, 1.0)


def _simple_forecast(data: np.ndarray, horizon: int = HORIZON) -> dict[str, list[float]]:
    tail = data[-min(len(data), 28):]
    mean_value = float(tail.mean())
    std_value = float(max(tail.std(), mean_value * 0.08))
    if len(data) > 7:
        trend = float((data[-1] - data[-7]) / 7.0)
    else:
        trend = 0.0

    point = []
    for index in range(horizon):
        seasonal_bump = 1.0 + (0.04 if index % 7 in {4, 5, 6} else 0.0)
        point.append(max(mean_value + trend * index, 1.0) * seasonal_bump)

    point_array = np.array(point)
    band = np.linspace(std_value * 0.7, std_value * 1.25, horizon)
    p10 = np.maximum(point_array - 1.15 * band, 0.0)
    p90 = point_array + 1.15 * band

    return {
        "point_forecast": point_array.tolist(),
        "p10": p10.tolist(),
        "p50": point_array.tolist(),
        "p90": p90.tolist(),
        "mean": point_array.tolist(),
    }


def _build_entry(
    data: np.ndarray,
    dates: pd.DatetimeIndex,
    raw_forecast: dict[str, list[float]],
    *,
    source: str,
) -> dict:
    forecast_dates = pd.date_range(dates[-1] + pd.Timedelta(days=1), periods=HORIZON, freq="D")
    point = np.array(raw_forecast["point_forecast"])
    p10 = np.array(raw_forecast["p10"])
    p90 = np.array(raw_forecast["p90"])

    return {
        "historical": data.tolist(),
        "point_forecast": raw_forecast["point_forecast"],
        "p10": raw_forecast["p10"],
        "p50": raw_forecast["p50"],
        "p90": raw_forecast["p90"],
        "mean": raw_forecast["mean"],
        "dates_historical": [item.strftime("%Y-%m-%d") for item in dates],
        "dates_forecast": [item.strftime("%Y-%m-%d") for item in forecast_dates],
        "total_revenue": float(point.sum()),
        "best_case_total": float(p90.sum()),
        "worst_case_total": float(p10.sum()),
        "peak_daily": float(point.max()),
        "risk_score": float(np.mean((p90 - p10) / np.maximum(point, 1.0))),
        "source": source,
    }


def build_forecasts_from_series(series: SeriesBundle) -> dict[str, dict]:
    indonesia_series = _project_series(
        series.values,
        growth_start=1.02,
        growth_end=1.18,
        volatility=0.10,
        seed=7,
    )
    thailand_series = _project_series(
        series.values,
        growth_start=1.00,
        growth_end=1.10,
        volatility=0.08,
        seed=17,
    )
    dual_series = _project_series(
        series.values,
        growth_start=1.05,
        growth_end=1.24,
        volatility=0.16,
        seed=29,
    )

    scenario_series = {
        "indonesia": indonesia_series,
        "thailand": thailand_series,
        "dual": dual_series,
    }

    return {
        name: _build_entry(
            data=values,
            dates=series.dates,
            raw_forecast=_simple_forecast(values),
            source="statistical_fallback",
        )
        for name, values in scenario_series.items()
    }


def estimate_forecast_quality(
    *,
    series: SeriesBundle | None,
    citations_count: int,
) -> ForecastQuality:
    if series is None or len(series.values) < 12:
        evidence_boost = min(12, citations_count * 4)
        confidence = min(86, 56 + evidence_boost)
        return ForecastQuality(
            method="estimate",
            confidence_label="estimated",
            estimated_confidence=confidence,
            mae=None,
            mape=None,
            sample_size=len(series.values) if series is not None else None,
            holdout_size=None,
            note="Exact MAE/MAPE is unavailable because the session does not include enough historical data for a meaningful backtest.",
        )

    holdout = min(14, max(5, len(series.values) // 5))
    train = series.values[:-holdout]
    actual = series.values[-holdout:]
    forecast = np.array(_simple_forecast(train, horizon=holdout)["point_forecast"])
    mae = float(np.mean(np.abs(actual - forecast)))
    safe_actual = np.maximum(actual, 1.0)
    mape = float(np.mean(np.abs((actual - forecast) / safe_actual)) * 100)
    confidence = int(max(35, min(94, round(100 - (mape * 1.6)))))

    return ForecastQuality(
        method="backtest",
        confidence_label="backtested",
        estimated_confidence=confidence,
        mae=round(mae, 2),
        mape=round(mape, 2),
        sample_size=int(len(series.values)),
        holdout_size=int(holdout),
        note="MAE and MAPE are computed on the most recent holdout window using the lightweight session forecaster.",
    )
