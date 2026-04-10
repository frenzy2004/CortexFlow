import numpy as np
import pandas as pd


def generate_base_sales_data(seed: int = 42) -> tuple[np.ndarray, pd.DatetimeIndex]:
    """Generate 365 days of synthetic Shopee batik seller revenue data (MYR)."""
    rng = np.random.default_rng(seed)
    days = 365
    dates = pd.date_range("2025-04-01", periods=days, freq="D")

    base_revenue = 600.0  # ~12 orders x RM50 AOV
    trend = np.linspace(1.0, 1.20, days)
    weekly = np.tile([1.0, 0.95, 0.92, 0.95, 1.0, 1.12, 1.15], 53)[:days]

    payday = np.zeros(days)
    for i, d in enumerate(dates):
        if d.day >= 25:
            payday[i] = 0.15

    campaigns = np.zeros(days)
    for i, d in enumerate(dates):
        if d.month == d.day and d.day <= 12:
            campaigns[i] = 0.8 if d.month in [11, 12] else 0.4
        if d.month == 3 and 10 <= d.day <= 30:
            campaigns[i] = max(campaigns[i], 0.5)

    noise = rng.normal(0, 0.08, days)
    daily_revenue = base_revenue * trend * weekly * (1 + payday + campaigns + noise)
    daily_revenue = np.maximum(daily_revenue, 50.0)

    return daily_revenue, dates


def create_scenario_data(base_data: np.ndarray, scenario: str) -> np.ndarray:
    """Create scenario-specific revenue modifications."""
    rng = np.random.default_rng(hash(scenario) % (2**31))
    data = base_data.copy()

    if scenario == "indonesia":
        growth = np.linspace(0.85, 1.35, len(data))
        data *= growth
        ramadan_boost = np.zeros(len(data))
        ramadan_boost[70:100] = 0.6
        data *= (1 + ramadan_boost)
    elif scenario == "thailand":
        growth = np.linspace(0.95, 1.15, len(data))
        data *= growth
        songkran = np.zeros(len(data))
        songkran[10:20] = 0.4
        data *= (1 + songkran)
    elif scenario == "dual":
        growth = np.linspace(0.80, 1.45, len(data))
        data *= growth
        data += rng.normal(0, base_data.mean() * 0.12, len(data))

    return np.maximum(data, 10.0)


def generate_all_scenarios() -> dict[str, tuple[np.ndarray, pd.DatetimeIndex]]:
    """Generate base + 3 scenario datasets."""
    base_data, dates = generate_base_sales_data()
    return {
        "indonesia": (create_scenario_data(base_data, "indonesia"), dates),
        "thailand": (create_scenario_data(base_data, "thailand"), dates),
        "dual": (create_scenario_data(base_data, "dual"), dates),
    }
