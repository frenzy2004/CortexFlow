import os
import asyncio
import logging
from dotenv import load_dotenv
from openai import AsyncOpenAI, RateLimitError, APIStatusError

load_dotenv()

logger = logging.getLogger(__name__)

GMI_API_KEY = os.getenv("GMI_API_KEY", "")
HF_TOKEN = os.getenv("HF_TOKEN", "")

GMI_BASE_URL = "https://api.gmi-serving.com/v1"

llm_client = AsyncOpenAI(
    api_key=GMI_API_KEY,
    base_url=GMI_BASE_URL,
)

LLM_MODEL = "deepseek-ai/DeepSeek-V3.2"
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
