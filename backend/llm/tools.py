"""
OpenAI-compatible tool definitions for GLM 5.1 agents.
These follow the standard function-calling schema.
"""

WEB_SEARCH_TOOL = {
    "type": "function",
    "function": {
        "name": "web_search",
        "description": (
            "Search the web for current information about a topic. "
            "Use this for finding recent news, statistics, market data, and trends."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "The search query to look up",
                },
            },
            "required": ["query"],
        },
    },
}

BROWSE_URL_TOOL = {
    "type": "function",
    "function": {
        "name": "browse_url",
        "description": (
            "Navigate to a specific URL and extract the page content. "
            "Use this to read articles, reports, and web pages for detailed information."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "url": {
                    "type": "string",
                    "description": "The full URL to navigate to (must include https://)",
                },
                "reason": {
                    "type": "string",
                    "description": "Why you are visiting this URL — what information you expect to find",
                },
            },
            "required": ["url", "reason"],
        },
    },
}

EXTRACT_CONTENT_TOOL = {
    "type": "function",
    "function": {
        "name": "extract_content",
        "description": (
            "Extract specific information from the current browser page. "
            "Use this after browse_url to pull out key data points, numbers, or quotes."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "what_to_extract": {
                    "type": "string",
                    "description": "Description of what specific data or information to extract from the page",
                },
            },
            "required": ["what_to_extract"],
        },
    },
}

# All tools available to research agents
RESEARCH_TOOLS = [WEB_SEARCH_TOOL, BROWSE_URL_TOOL, EXTRACT_CONTENT_TOOL]
