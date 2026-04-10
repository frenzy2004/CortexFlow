from __future__ import annotations

import logging

import httpx

from config import EXA_API_KEY
from models.schemas import Citation

logger = logging.getLogger(__name__)

EXA_SEARCH_URL = "https://api.exa.ai/search"


async def search_market_context(query: str, market_hint: str | None = None) -> list[Citation]:
    if not EXA_API_KEY:
        return []

    enriched_query = query
    if market_hint:
        enriched_query = f"{query} {market_hint} ecommerce market demand compliance"

    payload = {
        "query": enriched_query,
        "type": "auto",
        "numResults": 4,
    }
    headers = {
        "x-api-key": EXA_API_KEY,
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(EXA_SEARCH_URL, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
    except Exception as exc:
        logger.warning("Exa search failed: %s", exc)
        return []

    citations: list[Citation] = []
    for index, result in enumerate(data.get("results", []), start=1):
        snippet = ""
        if isinstance(result.get("highlights"), list) and result["highlights"]:
            snippet = " ".join(str(item) for item in result["highlights"][:2])
        elif result.get("text"):
            snippet = str(result["text"])[:240]
        elif result.get("score") is not None:
            snippet = f"Relevance score: {result['score']}"
        else:
            snippet = "Fresh web result returned by Exa."

        citations.append(
            Citation(
                id=f"exa-{index}",
                title=result.get("title") or result.get("url") or f"Result {index}",
                url=result.get("url", ""),
                source=result.get("author") or "Exa web research",
                snippet=snippet,
                freshness=result.get("publishedDate") or result.get("published_date"),
                published_at=result.get("publishedDate") or result.get("published_date"),
            )
        )

    return citations
