from __future__ import annotations

import csv
import io
import re
from dataclasses import dataclass

import pandas as pd


DATE_HEADERS = {"date", "day", "ds", "period"}
VALUE_HEADERS = {"sales", "revenue", "orders", "gmv", "amount"}


@dataclass
class ParsedSalesData:
    metric: str
    dates: list[str]
    values: list[float]
    granularity: str
    source_label: str

    @property
    def rows(self) -> int:
        return len(self.values)

    @property
    def latest_value(self) -> float:
        return self.values[-1] if self.values else 0.0

    @property
    def average_value(self) -> float:
        return sum(self.values) / len(self.values) if self.values else 0.0


def _normalize_header(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", value.strip().lower()).strip("_")


def _coerce_numeric(value: str) -> float | None:
    cleaned = value.replace("RM", "").replace("$", "").replace(",", "").strip()
    if not cleaned:
        return None
    try:
        return float(cleaned)
    except ValueError:
        return None


def _detect_delimiter(text: str) -> str:
    first_line = next((line for line in text.splitlines() if line.strip()), "")
    if "\t" in first_line:
        return "\t"
    if first_line.count(",") >= 1:
        return ","
    return "|"


def _split_loose_line(line: str) -> list[str]:
    parts = re.split(r"\s{2,}", line.strip())
    if len(parts) > 1:
        return parts
    return [segment for segment in line.strip().split() if segment]


def _frame_from_text(text: str) -> pd.DataFrame:
    delimiter = _detect_delimiter(text)

    if delimiter in {",", "\t"}:
        reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)
        rows = [row for row in reader if any((value or "").strip() for value in row.values())]
        return pd.DataFrame(rows)

    lines = [line for line in text.splitlines() if line.strip()]
    if len(lines) < 2:
        raise ValueError("Need at least a header row and one data row.")

    header = _split_loose_line(lines[0])
    rows = []
    for line in lines[1:]:
        values = _split_loose_line(line)
        if len(values) < len(header):
            continue
        rows.append(dict(zip(header, values)))
    return pd.DataFrame(rows)


def parse_sales_data_text(text: str, source_label: str = "Pasted sales data") -> ParsedSalesData:
    if not text.strip():
        raise ValueError("Sales data text is empty.")

    frame = _frame_from_text(text)
    if frame.empty:
        raise ValueError("Could not parse any sales rows from the provided text.")

    frame.columns = [_normalize_header(str(column)) for column in frame.columns]
    date_column = next((column for column in frame.columns if column in DATE_HEADERS), None)
    value_column = next((column for column in frame.columns if column in VALUE_HEADERS), None)

    if date_column is None or value_column is None:
        raise ValueError("Expected a `date` column and one of `sales`, `revenue`, or `orders`.")

    normalized = pd.DataFrame(
        {
            "date": pd.to_datetime(frame[date_column], errors="coerce"),
            "value": frame[value_column].astype(str).map(_coerce_numeric),
        }
    ).dropna()

    if normalized.empty:
        raise ValueError("Dates or values could not be normalized from the provided data.")

    normalized = normalized.sort_values("date").drop_duplicates(subset=["date"])
    if len(normalized) < 5:
        raise ValueError("Provide at least 5 rows so ForkCast can estimate a trend.")

    date_deltas = normalized["date"].diff().dt.days.dropna()
    if not len(date_deltas):
        granularity = "daily"
    else:
        median_delta = float(date_deltas.median())
        if median_delta >= 27:
            granularity = "monthly"
        elif median_delta >= 6:
            granularity = "weekly"
        else:
            granularity = "daily"

    return ParsedSalesData(
        metric=value_column,
        dates=[item.strftime("%Y-%m-%d") for item in normalized["date"]],
        values=[float(item) for item in normalized["value"]],
        granularity=granularity,
        source_label=source_label,
    )
