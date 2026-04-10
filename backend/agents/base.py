"""
Base agent class. Wraps the GLM tool-calling loop with a persona system prompt.
Yields structured events for the orchestrator to forward via SSE.
"""
from typing import AsyncGenerator

from llm.client import run_agent_loop
from llm.tools import RESEARCH_TOOLS
from tools.registry import execute_tool


class BaseAgent:
    """
    Research agent that uses GLM 5.1 to research a forecast question
    from a specific analytical perspective.
    """

    name: str = "base"
    system_prompt: str = ""

    async def run(self, question: str) -> AsyncGenerator[dict, None]:
        """
        Run the agent research loop for the given question.

        Yields event dicts with "type" field plus type-specific fields.
        Adds an "agent" field to each event for the orchestrator to route.
        """
        async for event in run_agent_loop(
            system_prompt=self.system_prompt,
            user_message=self._build_user_prompt(question),
            tools=RESEARCH_TOOLS,
            tool_executor=execute_tool,
            max_iterations=8,
        ):
            # Tag each event with the agent name for SSE routing
            yield {**event, "agent": self.name}

    def _build_user_prompt(self, question: str) -> str:
        return (
            f"Forecast question: {question}\n\n"
            "Please research this question thoroughly using the available tools. "
            "Search for recent data, news, and analysis. Browse key sources. "
            "Then provide your detailed analysis and a structured conclusion.\n\n"
            "Your conclusion MUST include:\n"
            "- Your position (YES/NO/UNCERTAIN + probability estimate like 65%)\n"
            "- Top 3 pieces of supporting evidence\n"
            "- Your confidence level (0-100%)\n"
            "- Format your final conclusion as:\n"
            "  CONCLUSION: [your position]\n"
            "  PROBABILITY: [X%]\n"
            "  CONFIDENCE: [X%]\n"
            "  EVIDENCE: [bullet points]\n"
        )
