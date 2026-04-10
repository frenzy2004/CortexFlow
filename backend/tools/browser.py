"""
Browserbase integration for web research.

Manages a shared browser session (free tier = 1 concurrent session).
All browser access is serialized through an asyncio.Lock.
"""
import base64
import asyncio
import io
from typing import Optional

from browserbase import Browserbase
from playwright.async_api import async_playwright, Page, Browser

from config import BROWSERBASE_API_KEY, BROWSERBASE_PROJECT_ID


# Global shared state — one session for the app lifetime (demo scope)
_lock = asyncio.Lock()
_playwright = None
_browser: Optional[Browser] = None
_page: Optional[Page] = None
_bb: Optional[Browserbase] = None
_session_id: Optional[str] = None


async def _ensure_browser() -> tuple[Page, str]:
    """Lazily initialize or reuse the Browserbase session."""
    global _playwright, _browser, _page, _bb, _session_id

    if _page is not None and not _page.is_closed():
        return _page, _session_id  # type: ignore[return-value]

    if not BROWSERBASE_API_KEY or not BROWSERBASE_PROJECT_ID:
        raise RuntimeError(
            "BROWSERBASE_API_KEY and BROWSERBASE_PROJECT_ID must be set in .env"
        )

    _bb = Browserbase(api_key=BROWSERBASE_API_KEY)
    session = _bb.sessions.create(project_id=BROWSERBASE_PROJECT_ID)
    _session_id = session.id

    _playwright = await async_playwright().start()
    _browser = await _playwright.chromium.connect_over_cdp(session.connect_url)
    context = _browser.contexts[0] if _browser.contexts else await _browser.new_context()
    _page = context.pages[0] if context.pages else await context.new_page()

    return _page, _session_id


async def _capture_screenshot(page: Page) -> str:
    """Capture a thumbnail screenshot as base64 PNG."""
    screenshot_bytes = await page.screenshot(type="png")

    # Resize to thumbnail using Pillow
    try:
        from PIL import Image

        img = Image.open(io.BytesIO(screenshot_bytes))
        # Scale down to ~400px width for thumbnail
        ratio = 400 / img.width
        new_size = (400, int(img.height * ratio))
        img = img.resize(new_size, Image.Resampling.LANCZOS)
        buffer = io.BytesIO()
        img.save(buffer, format="PNG", optimize=True)
        screenshot_bytes = buffer.getvalue()
    except Exception:
        pass  # Use original if Pillow fails

    return base64.b64encode(screenshot_bytes).decode("utf-8")


async def browse_url(url: str, reason: str = "") -> dict:
    """
    Navigate to a URL and return page content + screenshot.

    Returns:
        dict with "url", "content", "screenshot" (base64 PNG)
    """
    async with _lock:
        page, _ = await _ensure_browser()
        try:
            await page.goto(url, wait_until="domcontentloaded", timeout=30_000)
            await page.wait_for_timeout(1500)  # Allow JS to render

            # Extract readable text content
            content = await page.evaluate("""() => {
                // Remove scripts, styles, nav, footer noise
                const remove = document.querySelectorAll(
                    'script,style,nav,footer,header,[role="navigation"],iframe'
                );
                remove.forEach(el => el.remove());
                return document.body ? document.body.innerText.trim().slice(0, 4000) : '';
            }""")

            screenshot = await _capture_screenshot(page)

            return {
                "url": url,
                "content": content or f"Page loaded: {url}",
                "screenshot": screenshot,
            }
        except Exception as e:
            return {
                "url": url,
                "content": f"Error loading {url}: {str(e)}",
                "screenshot": None,
            }


async def extract_content(what_to_extract: str) -> str:
    """
    Extract specific information from the current page.
    Sends the visible text back with a focused extraction hint.
    """
    async with _lock:
        page, _ = await _ensure_browser()
        try:
            content = await page.evaluate("""() => {
                const remove = document.querySelectorAll(
                    'script,style,nav,footer,header,[role="navigation"],iframe'
                );
                remove.forEach(el => el.remove());
                return document.body ? document.body.innerText.trim().slice(0, 6000) : '';
            }""")
            current_url = page.url
            return f"[Extracting '{what_to_extract}' from {current_url}]\n\n{content}"
        except Exception as e:
            return f"Error extracting content: {str(e)}"
