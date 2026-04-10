import os
import asyncio
import logging
from dotenv import load_dotenv
from openai import AsyncOpenAI, RateLimitError, APIStatusError

load_dotenv()

logger = logging.getLogger(__name__)

ZAI_API_KEY = os.getenv("ZAI_API_KEY", "")
GMI_API_KEY = os.getenv("GMI_API_KEY", "")
HF_TOKEN = os.getenv("HF_TOKEN", "")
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

GMI_BASE_URL = "https://api.gmi-serving.com/v1"

# Both clients use GMI Cloud. If a Z.ai key becomes available,
# change zai_client's base_url to "https://api.z.ai/api/paas/v4/"
# and ZAI_MODEL to "glm-5.1" to enable thinking mode.
zai_client = AsyncOpenAI(
    api_key=ZAI_API_KEY,
    base_url=GMI_BASE_URL,
)

gmi_client = AsyncOpenAI(
    api_key=GMI_API_KEY,
    base_url=GMI_BASE_URL,
)

# GLM-5.1 is rate-limited on this account. DeepSeek-V3.2 is fast and reliable.
# Switch to GLM-5.1 if/when rate limits are lifted or a Z.ai key is available.
ZAI_MODEL = "deepseek-ai/DeepSeek-V3.2"
GMI_MODEL = "zai-org/GLM-5-FP8"

MAX_RETRIES = 4
BASE_DELAY = 2.0


async def call_llm(client: AsyncOpenAI, **kwargs):
    """Wrapper with exponential backoff for rate-limit handling."""
    for attempt in range(MAX_RETRIES):
        try:
            return await client.chat.completions.create(**kwargs)
        except RateLimitError as e:
            if attempt == MAX_RETRIES - 1:
                raise
            delay = BASE_DELAY * (2 ** attempt)
            logger.warning(f"Rate limited (attempt {attempt + 1}), retrying in {delay}s...")
            await asyncio.sleep(delay)
        except APIStatusError as e:
            if e.status_code == 429:
                if attempt == MAX_RETRIES - 1:
                    raise
                delay = BASE_DELAY * (2 ** attempt)
                logger.warning(f"429 (attempt {attempt + 1}), retrying in {delay}s...")
                await asyncio.sleep(delay)
            else:
                raise
