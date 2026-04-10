from __future__ import annotations

from functools import lru_cache
from pathlib import Path

import pandas as pd

from models.schemas import SampleDataset

SAMPLE_DATA_DIR = Path(__file__).resolve().parents[1] / "fixtures" / "sample_data"

_SAMPLE_METADATA = {
    "public_ecommerce": {
        "label": "Public ecommerce sample",
        "description": "Weekly starter series shaped for a cross-border ecommerce seller, suitable when you only need a realistic public sample to start the conversation.",
        "source_label": "UCI Online Retail inspired starter sample",
        "source_url": "https://archive.ics.uci.edu/dataset/352/online-retail",
        "frequency": "weekly",
        "metric": "revenue",
        "filename": "public_ecommerce_sample.csv",
    },
    "singapore_benchmark": {
        "label": "Singapore online retail benchmark",
        "description": "Monthly benchmark-style series for retail momentum conversations, useful when the user wants a macro signal before sharing store data.",
        "source_label": "data.gov.sg retail benchmark inspired sample",
        "source_url": "https://data.gov.sg/datasets/d_8b5956aec84950c38ea24b265f8e182f/view",
        "frequency": "monthly",
        "metric": "revenue",
        "filename": "singapore_online_retail_benchmark.csv",
    },
    "starter_merchant": {
        "label": "Starter merchant dataset",
        "description": "Thirty-one days of merchant-style revenue and order history for quick testing when the user has no export ready yet.",
        "source_label": "Seeded merchant-style sample",
        "source_url": "https://data.gov.sg/datasets/d_65e4d47c3616d251f9a84ec1ad28f43c/view",
        "frequency": "daily",
        "metric": "revenue",
        "filename": "starter_merchant_dataset.csv",
    },
}


@lru_cache(maxsize=1)
def list_sample_datasets() -> list[SampleDataset]:
    datasets: list[SampleDataset] = []
    for dataset_id, metadata in _SAMPLE_METADATA.items():
        path = SAMPLE_DATA_DIR / metadata["filename"]
        row_count = max(0, len(path.read_text(encoding="utf-8").splitlines()) - 1)
        datasets.append(
            SampleDataset(
                id=dataset_id,
                label=metadata["label"],
                description=metadata["description"],
                source_label=metadata["source_label"],
                source_url=metadata["source_url"],
                frequency=metadata["frequency"],
                metric=metadata["metric"],
                rows=row_count,
            )
        )
    return datasets


def load_sample_dataset(dataset_id: str) -> tuple[SampleDataset, pd.DataFrame]:
    metadata = _SAMPLE_METADATA.get(dataset_id)
    if metadata is None:
        raise KeyError(f"Unknown sample dataset: {dataset_id}")

    dataset = next(item for item in list_sample_datasets() if item.id == dataset_id)
    frame = pd.read_csv(SAMPLE_DATA_DIR / metadata["filename"])
    return dataset, frame
