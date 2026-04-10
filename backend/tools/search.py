"""
Web search tool.

Uses DuckDuckGo's instant answer API (no key required) as a lightweight
search fallback. For a hackathon, this is sufficient for finding URLs
to then browse with Browserbase.
"""
import httpx
from urllib.parse import quote_plus


async def web_search(query: str) -> str:
    """
    Search the web and return a formatted list of results with URLs.
    Uses DuckDuckGo HTML search (no API key required).
    """
    try:
        encoded = quote_plus(query)
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            )
        }

        async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
            resp = await client.get(
                f"https://html.duckduckgo.com/html/?q={encoded}",
                headers=headers,
            )
            resp.raise_for_status()
            html = resp.text

        # Parse results from DuckDuckGo HTML response
        results = _parse_ddg_results(html, max_results=5)

        if not results:
            return f"No results found for: {query}"

        lines = [f"Search results for: {query}\n"]
        for i, r in enumerate(results, 1):
            lines.append(f"{i}. {r['title']}")
            lines.append(f"   URL: {r['url']}")
            lines.append(f"   {r['snippet']}")
            lines.append("")

        return "\n".join(lines)

    except Exception as e:
        return f"Search error: {str(e)}"


def _parse_ddg_results(html: str, max_results: int = 5) -> list[dict]:
    """Parse DuckDuckGo HTML search results."""
    results = []
    try:
        # Simple string-based parsing to avoid heavy dependencies
        import re

        # Find result blocks
        result_blocks = re.findall(
            r'class="result__body">(.*?)</div>\s*</div>',
            html,
            re.DOTALL,
        )

        for block in result_blocks[:max_results]:
            # Extract title
            title_match = re.search(
                r'class="result__a"[^>]*>(.*?)</a>', block, re.DOTALL
            )
            title = re.sub(r"<[^>]+>", "", title_match.group(1)) if title_match else "No title"

            # Extract URL
            url_match = re.search(
                r'class="result__url"[^>]*>(.*?)</a>', block, re.DOTALL
            )
            url = re.sub(r"<[^>]+>", "", url_match.group(1)).strip() if url_match else ""
            if url and not url.startswith("http"):
                url = "https://" + url

            # Extract snippet
            snippet_match = re.search(
                r'class="result__snippet"[^>]*>(.*?)</a>', block, re.DOTALL
            )
            snippet = re.sub(r"<[^>]+>", "", snippet_match.group(1) if snippet_match else "")
            snippet = snippet.strip()[:200]

            if title and url:
                results.append({
                    "title": title.strip(),
                    "url": url,
                    "snippet": snippet,
                })
    except Exception:
        pass

    return results
