from __future__ import annotations

import asyncio
import logging
import os
from dataclasses import dataclass
from typing import Any

from dotenv import load_dotenv
from openai import APIConnectionError, APIStatusError, AsyncOpenAI, RateLimitError

load_dotenv()

logger = logging.getLogger(__name__)

ZAI_API_KEY = os.getenv("ZAI_API_KEY", "")
GMI_API_KEY = os.getenv("GMI_API_KEY", "")
HF_TOKEN = os.getenv("HF_TOKEN", "")
EXA_API_KEY = os.getenv("EXA_API_KEY", "")

CORS_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
CORS_ORIGINS.extend(
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip()
)
CORS_ORIGINS = list(dict.fromkeys(CORS_ORIGINS))

GMI_BASE_URL = os.getenv("GMI_BASE_URL", "https://api.gmi-serving.com/v1")
ZAI_BASE_URL = os.getenv("ZAI_BASE_URL", GMI_BASE_URL)

PRIMARY_REASONING_MODEL = os.getenv("PRIMARY_REASONING_MODEL", "glm-5.1")
BACKUP_REASONING_MODEL = os.getenv(
    "BACKUP_REASONING_MODEL",
    "deepseek-ai/DeepSeek-V3.2",
)
WORLD_REASONING_MODEL = os.getenv("WORLD_REASONING_MODEL", PRIMARY_REASONING_MODEL)

MAX_RETRIES = 4
BASE_DELAY = 2.0


def _build_client(api_key: str, base_url: str) -> AsyncOpenAI | None:
    if not api_key:
        return None
    return AsyncOpenAI(api_key=api_key, base_url=base_url)


gmi_client = _build_client(GMI_API_KEY, GMI_BASE_URL)
zai_client = _build_client(ZAI_API_KEY, ZAI_BASE_URL)

# Backward-compatible aliases for the original pipeline modules.
ZAI_MODEL = BACKUP_REASONING_MODEL
GMI_MODEL = WORLD_REASONING_MODEL


@dataclass(frozen=True)
class RouteOutcome:
    response: Any
    route_label: str
    model: str


@dataclass(frozen=True)
class RouteConfig:
    label: str
    client: AsyncOpenAI
    model: str


def _build_route_list(
    *,
    primary_model: str | None = None,
    backup_model: str | None = None,
) -> list[RouteConfig]:
    routes: list[RouteConfig] = []

    if gmi_client is not None:
        routes.append(
            RouteConfig(
                label="glm_primary",
                client=gmi_client,
                model=primary_model or PRIMARY_REASONING_MODEL,
            )
        )

    if zai_client is not None:
        routes.append(
            RouteConfig(
                label="deepseek_backup",
                client=zai_client,
                model=backup_model or BACKUP_REASONING_MODEL,
            )
        )

    if not routes:
        raise RuntimeError(
            "No reasoning client is configured. Add GMI_API_KEY and/or ZAI_API_KEY."
        )

    deduped: list[RouteConfig] = []
    seen: set[tuple[str, str]] = set()
    for route in routes:
        identity = (route.label, route.model)
        if identity in seen:
            continue
        seen.add(identity)
        deduped.append(route)
    return deduped


async def call_llm(client: AsyncOpenAI, **kwargs):
    """Wrapper with exponential backoff for rate-limit handling."""
    for attempt in range(MAX_RETRIES):
        try:
            return await client.chat.completions.create(**kwargs)
        except RateLimitError:
            if attempt == MAX_RETRIES - 1:
                raise
            delay = BASE_DELAY * (2 ** attempt)
            logger.warning(
                "Rate limited (attempt %s), retrying in %ss...",
                attempt + 1,
                delay,
            )
            await asyncio.sleep(delay)
        except APIStatusError as exc:
            if exc.status_code == 429:
                if attempt == MAX_RETRIES - 1:
                    raise
                delay = BASE_DELAY * (2 ** attempt)
                logger.warning(
                    "429 (attempt %s), retrying in %ss...",
                    attempt + 1,
                    delay,
                )
                await asyncio.sleep(delay)
            else:
                raise


async def call_reasoning_model(
    *,
    messages: list[dict[str, str]],
    temperature: float = 0.4,
    response_format: dict[str, Any] | None = None,
    primary_model: str | None = None,
    backup_model: str | None = None,
) -> RouteOutcome:
    """Call GLM first, then fall back to DeepSeek if needed."""

    last_error: Exception | None = None
    routes = _build_route_list(
        primary_model=primary_model,
        backup_model=backup_model,
    )

    for route in routes:
        try:
            kwargs: dict[str, Any] = {
                "model": route.model,
                "messages": messages,
                "temperature": temperature,
            }
            if response_format is not None:
                kwargs["response_format"] = response_format

            response = await call_llm(route.client, **kwargs)
            return RouteOutcome(
                response=response,
                route_label=route.label,
                model=route.model,
            )
        except (RateLimitError, APIStatusError, APIConnectionError, RuntimeError) as exc:
            logger.warning("Route %s failed: %s", route.label, exc)
            last_error = exc
            continue

    if last_error is not None:
        raise last_error

    raise RuntimeError("No reasoning route could be executed.")
