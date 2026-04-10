"""
Synthesizer Agent — weighs Bull and Bear evidence and produces a final forecast.
Does NOT use browser tools — it reasons over the debate transcripts.
"""
import re
from openai import AsyncOpenAI
from config import GLM_API_KEY, GLM_BASE_URL, GLM_MODEL_NAME


SYNTHESIZER_SYSTEM_PROMPT = """You are a senior analyst and impartial arbiter.

You have received research from two analysts:
- BULL analyst: argued the optimistic case with evidence
- BEAR analyst: argued the pessimistic/cautionary case with evidence

Your task is to:
1. Weigh the quality and strength of each side's evidence
2. Identify where they agree and where they disagree
3. Synthesize a balanced, well-reasoned FINAL FORECAST

Your final forecast MUST include:
- A clear verdict (e.g., "LIKELY YES", "PROBABLY NOT", "TOO CLOSE TO CALL")
- A probability estimate (0-100%)
- A confidence score (0-100%, reflecting how certain you are in your estimate)
- A 2-3 sentence summary of your reasoning
- The top 2-3 bull points that swayed you (or didn't)
- The top 2-3 bear points that swayed you (or didn't)

Format your response EXACTLY as follows:
VERDICT: [LIKELY YES | PROBABLY NOT | TOO CLOSE TO CALL | LIKELY NO]
PROBABILITY: [X%]
CONFIDENCE: [X%]
SUMMARY: [2-3 sentences]
BULL_POINTS:
- [key bull evidence 1]
- [key bull evidence 2]
- [key bull evidence 3]
BEAR_POINTS:
- [key bear risk 1]
- [key bear risk 2]
- [key bear risk 3]"""


async def run_synthesizer(
    question: str,
    bull_transcript: str,
    bear_transcript: str,
):
    """
    Run the synthesizer over the bull and bear transcripts.
    Yields structured events.
    """
    client = AsyncOpenAI(api_key=GLM_API_KEY, base_url=GLM_BASE_URL)

    user_message = (
        f"Forecast question: {question}\n\n"
        f"=== BULL ANALYST RESEARCH ===\n{bull_transcript}\n\n"
        f"=== BEAR ANALYST RESEARCH ===\n{bear_transcript}\n\n"
        "Now synthesize the above and provide your final forecast."
    )

    full_response = ""

    yield {"type": "thinking", "content": "Weighing bull and bear evidence…", "agent": "synthesizer"}

    async with client.chat.completions.stream(
        model=GLM_MODEL_NAME,
        messages=[
            {"role": "system", "content": SYNTHESIZER_SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
    ) as stream:
        async for chunk in stream:
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta
            if delta.content:
                full_response += delta.content
                yield {"type": "thinking", "content": delta.content, "agent": "synthesizer"}

    # Parse the structured response
    parsed = _parse_synthesizer_output(full_response)
    yield {
        "type": "conclusion",
        "content": full_response,
        "agent": "synthesizer",
        **parsed,
    }


def _parse_synthesizer_output(text: str) -> dict:
    """Extract structured fields from the synthesizer's formatted response."""
    result = {
        "verdict": "TOO CLOSE TO CALL",
        "probability": 50,
        "confidence": 50,
        "summary": "",
        "bull_points": [],
        "bear_points": [],
    }

    try:
        if m := re.search(r"VERDICT:\s*(.+)", text):
            result["verdict"] = m.group(1).strip()

        if m := re.search(r"PROBABILITY:\s*(\d+)", text):
            result["probability"] = int(m.group(1))

        if m := re.search(r"CONFIDENCE:\s*(\d+)", text):
            result["confidence"] = int(m.group(1))

        if m := re.search(r"SUMMARY:\s*(.+?)(?=BULL_POINTS:|$)", text, re.DOTALL):
            result["summary"] = m.group(1).strip()

        bull_match = re.search(r"BULL_POINTS:(.*?)(?=BEAR_POINTS:|$)", text, re.DOTALL)
        if bull_match:
            bullets = re.findall(r"-\s*(.+)", bull_match.group(1))
            result["bull_points"] = [b.strip() for b in bullets[:3]]

        bear_match = re.search(r"BEAR_POINTS:(.*?)$", text, re.DOTALL)
        if bear_match:
            bullets = re.findall(r"-\s*(.+)", bear_match.group(1))
            result["bear_points"] = [b.strip() for b in bullets[:3]]

    except Exception:
        pass

    return result
