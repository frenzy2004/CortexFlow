---
title: "feat: CortexFlow Agentic Forecasting App"
type: feat
status: completed
date: 2026-04-10
origin: docs/brainstorms/2026-04-10-cortexflow-agentic-forecasting-requirements.md
---

# feat: CortexFlow Agentic Forecasting App

## Overview

Build a ChatGPT-like web app that showcases GLM 5.1's tool-calling capabilities through a Bull vs. Bear multi-agent debate architecture for SEA e-commerce forecasting. 24-hour hackathon timeline — FastAPI backend, Next.js frontend, Browserbase for web research, SSE for real-time streaming.

## Problem Frame

Hackathon participants need to demonstrate GLM 5.1's agentic capabilities in a compelling, demo-friendly application. CortexFlow makes the model's tool-calling, reasoning, and multi-agent orchestration visible to judges through a polished chat interface. (see origin: docs/brainstorms/2026-04-10-cortexflow-agentic-forecasting-requirements.md)

## Requirements Trace

- R1. Chat interface — ChatGPT-like conversational UI for SEA e-commerce forecasting questions
- R2. Visible chain-of-thought — expandable UI blocks showing reasoning, actions, tool calls
- R3. Multi-agent debate — Bull (optimistic) + Bear (pessimistic) + Synthesizer agents
- R4. Parallel agent execution — concurrent research agents with simultaneous UI progress
- R5. Browser action log with thumbnails — action log with screenshots from browser sessions
- R6. Web research via Browserbase — managed browser service for web research
- R7. GLM 5.1 as primary model — all agent orchestration uses GLM 5.1
- R8. SSE streaming — real-time agent progress from backend to frontend

## Scope Boundaries

- No auth, persistence, or multi-user support
- No live browser streaming (VNC) — action log with thumbnails only
- No statistical forecasting models (TimesFM) — pure LLM-driven
- No historical accuracy tracking
- Demo-quality, not production (see origin)

## Context & Research

### Key Technical Findings

**GLM 5.1 API:**
- OpenAI-compatible API format — can use the OpenAI Python SDK with `base_url="https://open.bigmodel.cn/api/paas/v4"`
- Tool definitions follow OpenAI's function-calling schema exactly
- Supports parallel tool calls (multiple entries in `tool_calls` array)
- Supports streaming via `stream=True` with tool call deltas
- Has a built-in `web_search` tool type: `{"type": "web_search", "web_search": {"enable": true}}`
- Python SDK: `pip install zhipuai` (or use `openai` SDK with custom base_url)

**Browserbase:**
- Python SDK: `pip install browserbase`
- Connects via Playwright CDP: `p.chromium.connect_over_cdp(session.connect_url)`
- Screenshots via standard Playwright: `page.screenshot()`
- Built-in session recordings and logs via `bb.sessions.recording.retrieve()` / `bb.sessions.logs.list()`
- Free tier: ~100 browser-minutes/month, 1 concurrent session — sufficient for demo
- Best hackathon choice vs. Hyperbrowser (30 min trial) and Steel (limited trial)

**SSE Streaming Pattern:**
- Backend: `sse-starlette` with `asyncio.Queue` fan-in from parallel agent tasks
- Frontend: `@microsoft/fetch-event-source` (supports POST, unlike native EventSource)
- Multiplex via SSE `event:` field: `bull_agent`, `bear_agent`, `synthesizer`, `agent_complete`, `error`, `done`
- Each agent task pushes to shared queue; generator pulls and yields

### Institutional Learnings

- Team has prior experience with FastAPI + Next.js + SSE from the ForkCast project

## Key Technical Decisions

- **OpenAI SDK over zhipuai SDK**: Since GLM 5.1 is OpenAI-compatible, using the OpenAI SDK gives us a familiar interface and makes it easy to swap models during development/testing. One `base_url` change is all that's needed.
- **asyncio.Queue fan-in for SSE**: Standard pattern for merging parallel async producers into a single SSE stream. Each agent pushes to the queue; the endpoint generator yields from it.
- **`@microsoft/fetch-event-source` on frontend**: Native EventSource only supports GET. Our forecast endpoint needs POST with a request body.
- **Browserbase free tier is sufficient**: ~100 min for hackathon demo. One concurrent session means agents share browser turns (not truly parallel browsing), but this is acceptable for demo.
- **Single Browserbase session shared across agents**: Since free tier allows only 1 concurrent session, Bull and Bear agents take turns browsing. Research steps interleave — the UI still shows parallel progress because LLM reasoning happens in parallel, only browser actions are serialized.

## Open Questions

### Resolved During Planning

- **GLM 5.1 model ID string**: Likely `glm-5-plus` or similar. Team should verify on `open.bigmodel.cn` at hackathon start. Code should use a `MODEL_NAME` env var for easy switching.
- **Browserbase concurrent sessions**: Free tier = 1 concurrent. Design agents to share a browser session queue rather than running truly parallel browser sessions.
- **SSE event structure**: Use SSE `event:` field for multiplexing (`bull_agent`, `bear_agent`, `synthesizer`, `agent_complete`, `error`, `done`). Data payload is JSON with `step`, `content`, `progress` fields.

### Deferred to Implementation

- Exact GLM 5.1 tool definitions for each agent tool (search, browse, extract) — shape is known (OpenAI format), exact parameters TBD during implementation
- Browserbase screenshot capture frequency — try every navigation + every significant action; tune during testing
- Synthesizer prompt engineering — how to frame the Bull vs. Bear debate for best GLM 5.1 output

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

```
User Question
     │
     ▼
┌─────────────────────────────────┐
│  FastAPI /api/forecast (POST)   │
│  Creates SSE EventSourceResponse│
└──────────┬──────────────────────┘
           │
     ┌─────┴─────┐
     ▼           ▼
┌─────────┐ ┌─────────┐      Both push to
│  Bull   │ │  Bear   │      shared asyncio.Queue
│  Agent  │ │  Agent  │      via SSE events
└────┬────┘ └────┬────┘
     │           │
     │  Each agent loop:
     │  1. GLM 5.1 tool-call → get tool calls
     │  2. Execute tools (search, browse via Browserbase)
     │  3. Stream reasoning + tool results to queue
     │  4. Feed tool results back to GLM 5.1
     │  5. Repeat until agent reaches conclusion
     │
     └─────┬─────┘
           ▼
    ┌──────────────┐
    │ Synthesizer  │  Runs after both agents complete
    │   Agent      │  Gets Bull + Bear conclusions
    │              │  Produces final forecast + confidence
    └──────────────┘
           │
           ▼
    SSE "done" event → Frontend shows final forecast
```

**Frontend Component Tree:**
```
ChatPage
├── MessageList
│   ├── UserMessage
│   └── ForecastResponse
│       ├── AgentPanel (Bull) ──── expandable steps
│       │   ├── ThinkingStep
│       │   ├── ToolCallStep
│       │   └── BrowserActionLog (with thumbnails)
│       ├── AgentPanel (Bear) ──── expandable steps
│       │   └── ...
│       ├── SynthesizerPanel
│       │   └── FinalForecast (confidence score, reasoning)
│       └── ProgressIndicator
└── ChatInput
```

## Implementation Units

### Phase 1: Foundation (Backend + Frontend scaffold)

- [ ] **Unit 1: Project scaffolding and configuration**

  **Goal:** Set up the monorepo structure with FastAPI backend and Next.js frontend, all dependencies, and dev tooling.

  **Requirements:** Foundation for all R1-R8

  **Dependencies:** None

  **Files:**
  - Create: `backend/main.py` — FastAPI app entry point
  - Create: `backend/requirements.txt` — Python dependencies
  - Create: `backend/config.py` — Environment config (GLM API key, Browserbase key, model name)
  - Create: `backend/.env.example` — Template for env vars
  - Create: `frontend/package.json` — Next.js app dependencies
  - Create: `frontend/app/layout.tsx` — Root layout
  - Create: `frontend/app/page.tsx` — Chat page entry
  - Create: `frontend/tailwind.config.ts` — Tailwind config
  - Create: `docker-compose.yml` — Optional, for running both services

  **Approach:**
  - FastAPI with `sse-starlette`, `openai`, `browserbase`, `playwright` dependencies
  - Next.js 14+ with App Router, Tailwind CSS, `@microsoft/fetch-event-source`
  - Single `.env` pattern for API keys: `GLM_API_KEY`, `GLM_MODEL_NAME`, `GLM_BASE_URL`, `BROWSERBASE_API_KEY`, `BROWSERBASE_PROJECT_ID`

  **Verification:**
  - `uvicorn backend.main:app` starts without errors
  - `npm run dev` in frontend starts without errors
  - Both services can communicate (CORS configured)

- [ ] **Unit 2: GLM 5.1 client wrapper with tool-calling**

  **Goal:** Create a reusable GLM client that handles tool-calling loops and streams intermediate steps.

  **Requirements:** R7

  **Dependencies:** Unit 1

  **Files:**
  - Create: `backend/llm/client.py` — GLM client wrapper using OpenAI SDK
  - Create: `backend/llm/tools.py` — Tool definitions (search, browse, extract)
  - Create: `backend/llm/__init__.py`

  **Approach:**
  - Use `openai.AsyncOpenAI` with `base_url` pointing to Zhipu API
  - Implement an async generator `run_agent_loop(system_prompt, messages, tools)` that:
    1. Calls GLM 5.1 with tools
    2. Yields each reasoning step and tool call as structured events
    3. Executes tool calls and feeds results back
    4. Repeats until the model produces a final text response (no more tool calls)
  - Tool definitions follow OpenAI function-calling schema
  - Support streaming (`stream=True`) for real-time token output

  **Patterns to follow:**
  - OpenAI SDK's standard tool-calling loop pattern
  - Yield intermediate events as dicts: `{"type": "thinking", "content": "..."}`, `{"type": "tool_call", "name": "...", "args": {...}}`, `{"type": "tool_result", "name": "...", "result": "..."}`

  **Verification:**
  - Can make a tool-calling request to GLM 5.1 and get back structured tool calls
  - Agent loop correctly iterates until final response

### Phase 2: Tools and Browser Integration

- [ ] **Unit 3: Browserbase integration and browser tools**

  **Goal:** Implement the browser research tools that agents can invoke via GLM 5.1 tool-calling.

  **Requirements:** R5, R6

  **Dependencies:** Unit 2

  **Files:**
  - Create: `backend/tools/browser.py` — Browserbase session management and browsing tools
  - Create: `backend/tools/search.py` — Web search tool (can use GLM's built-in web_search or a search API)
  - Create: `backend/tools/__init__.py`
  - Create: `backend/tools/registry.py` — Tool registry mapping tool names to execution functions

  **Approach:**
  - `BrowserManager` class that manages a shared Browserbase session
  - Tools: `web_search(query)`, `browse_url(url)`, `extract_content(url, selector)` 
  - Each browser action captures a screenshot via Playwright and stores it with a description
  - Screenshots saved as base64 thumbnails (resized to ~300px width) for SSE transmission
  - Use an `asyncio.Lock` to serialize browser access since free tier = 1 concurrent session
  - Consider also using GLM's built-in `web_search` tool for quick searches that don't need screenshots

  **Test scenarios:**
  - Browser session creates and connects successfully
  - Screenshot capture works on navigation
  - Browser lock prevents concurrent access conflicts

  **Verification:**
  - Can browse a URL via Browserbase and get back page content + screenshot
  - Tool registry correctly dispatches tool calls from GLM to execution functions

### Phase 3: Agent Orchestration

- [ ] **Unit 4: Bull and Bear agent implementations**

  **Goal:** Create the two debate agents with distinct personas and research strategies.

  **Requirements:** R3, R4

  **Dependencies:** Units 2, 3

  **Files:**
  - Create: `backend/agents/base.py` — Base agent class with common research loop
  - Create: `backend/agents/bull.py` — Bull (optimistic) agent
  - Create: `backend/agents/bear.py` — Bear (pessimistic) agent
  - Create: `backend/agents/__init__.py`

  **Approach:**
  - Base agent class wraps the GLM client's `run_agent_loop` with a persona-specific system prompt
  - Bull agent system prompt: instructed to research and argue the optimistic case for the forecast question, seek supporting evidence
  - Bear agent system prompt: instructed to research and argue the pessimistic/cautionary case, seek counter-evidence and risks
  - Both agents have access to the same tools (search, browse, extract)
  - Each agent yields structured events as it works: `thinking`, `tool_call`, `tool_result`, `browser_action`, `conclusion`
  - Agent output culminates in a structured conclusion: position, confidence, key evidence points

  **Verification:**
  - Given a forecast question, Bull agent produces an optimistic analysis with evidence
  - Given the same question, Bear agent produces a pessimistic analysis with counter-evidence
  - Both agents successfully use tools during their research

- [ ] **Unit 5: Synthesizer agent and orchestration endpoint**

  **Goal:** Create the synthesizer agent and the main forecast endpoint that orchestrates Bull, Bear, and Synthesizer in sequence with SSE streaming.

  **Requirements:** R3, R4, R8

  **Dependencies:** Unit 4

  **Files:**
  - Create: `backend/agents/synthesizer.py` — Synthesizer agent
  - Create: `backend/agents/orchestrator.py` — Main orchestration logic
  - Modify: `backend/main.py` — Add `/api/forecast` POST endpoint

  **Approach:**
  - Synthesizer receives both agents' conclusions and produces:
    - Final forecast (yes/no/probability)
    - Confidence score (0-100%)
    - Key reasoning summary weighing Bull vs. Bear evidence
    - Areas of agreement and disagreement
  - Orchestrator:
    1. Creates shared `asyncio.Queue` for SSE events
    2. Launches Bull and Bear as concurrent `asyncio.create_task`
    3. Each agent pushes events to queue with agent name prefix
    4. After both complete, launches Synthesizer with their conclusions
    5. Yields `done` event when synthesizer finishes
  - SSE endpoint uses `EventSourceResponse` from `sse-starlette`
  - Event types: `bull_agent`, `bear_agent`, `synthesizer`, `agent_complete`, `error`, `done`
  - Each event data payload: `{"step": "thinking|tool_call|tool_result|browser_action|conclusion", "content": "...", "progress": 0.0-1.0, "screenshot": "base64..." (optional)}`

  **Verification:**
  - POST to `/api/forecast` with a question returns an SSE stream
  - Bull and Bear events interleave (parallel execution)
  - Synthesizer events follow after both agents complete
  - Stream ends with `done` event

### Phase 4: Frontend

- [ ] **Unit 6: Chat interface and message components**

  **Goal:** Build the ChatGPT-like chat interface with message input and display.

  **Requirements:** R1

  **Dependencies:** Unit 1

  **Files:**
  - Create: `frontend/app/page.tsx` — Main chat page (update from scaffold)
  - Create: `frontend/components/ChatInput.tsx` — Message input with submit
  - Create: `frontend/components/MessageList.tsx` — Scrollable message list
  - Create: `frontend/components/UserMessage.tsx` — User message bubble
  - Create: `frontend/lib/types.ts` — TypeScript types for agent events, messages, state

  **Approach:**
  - Clean, minimal ChatGPT-inspired design with Tailwind
  - Dark theme for demo visual impact
  - Auto-scroll to latest message
  - Input disabled while forecast is running
  - State: array of messages, each with role (user/assistant) and content
  - Pre-populate with example questions as placeholder text: "Will Shopee's GMV in Vietnam grow >20% this quarter?"

  **Verification:**
  - Can type and submit a message
  - Messages display in a scrollable list
  - UI is responsive and visually polished

- [ ] **Unit 7: Agent panels with chain-of-thought visualization**

  **Goal:** Build the real-time agent visualization panels that show parallel Bull/Bear research and the Synthesizer's final verdict.

  **Requirements:** R2, R4, R5

  **Dependencies:** Units 5, 6

  **Files:**
  - Create: `frontend/components/ForecastResponse.tsx` — Container for the full forecast response
  - Create: `frontend/components/AgentPanel.tsx` — Individual agent panel (Bull/Bear/Synthesizer)
  - Create: `frontend/components/AgentStep.tsx` — Individual step within an agent (thinking, tool call, result)
  - Create: `frontend/components/BrowserActionLog.tsx` — Browser action log with thumbnail screenshots
  - Create: `frontend/components/FinalForecast.tsx` — Synthesizer's final verdict display
  - Create: `frontend/components/ProgressIndicator.tsx` — Agent progress indicator
  - Create: `frontend/hooks/useForecast.ts` — Custom hook for SSE connection and state management

  **Approach:**
  - `useForecast` hook:
    - Uses `@microsoft/fetch-event-source` to POST to `/api/forecast`
    - Maintains state: `Record<string, AgentState>` for bull/bear/synthesizer
    - Each AgentState: `{ steps: Step[], status: "idle"|"running"|"complete"|"error", conclusion?: string }`
    - Routes events by `event.event` field to the correct agent state
  - `ForecastResponse` shows two `AgentPanel`s side by side (Bull left, Bear right) with Synthesizer below
  - `AgentPanel` shows agent name, status badge, and expandable list of steps
  - Each step type has distinct styling:
    - Thinking: italic text with pulsing indicator
    - Tool call: tool name + args in a code-like block
    - Tool result: collapsed by default, expandable
    - Browser action: action description + thumbnail screenshot
  - `BrowserActionLog`: horizontal scroll of action cards, each with a small screenshot thumbnail and action description
  - `FinalForecast`: prominent display of probability, confidence score, and reasoning summary
  - Bull panel: green-tinted accent, Bear panel: red-tinted accent, Synthesizer: gold/neutral accent

  **Verification:**
  - SSE events from backend render as real-time step updates in the correct agent panel
  - Both agents show progress simultaneously
  - Browser actions display with thumbnail screenshots
  - Synthesizer verdict displays prominently after debate concludes
  - Expandable/collapsible steps work correctly

### Phase 5: Polish and Demo Prep

- [ ] **Unit 8: Demo polish and integration testing**

  **Goal:** End-to-end integration testing, error handling, and visual polish for the hackathon demo.

  **Requirements:** All R1-R8, Success Criteria

  **Dependencies:** Units 1-7

  **Files:**
  - Modify: `frontend/app/page.tsx` — Add branding, header, example questions
  - Modify: `frontend/components/ForecastResponse.tsx` — Loading states, error states
  - Modify: `backend/agents/orchestrator.py` — Error recovery, timeouts
  - Create: `frontend/public/logo.svg` — CortexFlow logo/branding
  - Modify: `backend/main.py` — Health check endpoint, static file serving

  **Approach:**
  - Add CortexFlow branding and "Powered by GLM 5.1" badge
  - Add example question buttons for quick demo starts
  - Add error handling: if an agent fails, show partial results from the other
  - Add timeouts: if an agent takes >60s, force-complete with available evidence
  - Add loading skeletons/animations during agent startup
  - Test full flow: question → Bull+Bear research → Synthesizer → forecast display
  - Prepare 2-3 demo questions that reliably produce impressive results

  **Verification:**
  - Full forecast cycle completes within ~2-3 minutes (success criterion)
  - Error states display gracefully (partial results, retry option)
  - Demo questions produce compelling, visible agent activity
  - App looks polished and demo-ready

## System-Wide Impact

- **Interaction graph:** Single request/response flow. User → FastAPI → GLM 5.1 API + Browserbase → SSE → Next.js. No callbacks or webhooks.
- **Error propagation:** Agent errors are isolated — if Bull fails, Bear can still complete. Synthesizer works with available evidence. Errors surface as SSE `error` events.
- **State lifecycle risks:** SSE connection drop means lost forecast. No persistence — user must re-ask. Acceptable for demo.
- **API surface parity:** Single endpoint: `POST /api/forecast`. No other consumers.
- **Integration coverage:** End-to-end test = submit question, verify SSE events arrive in correct order, verify final forecast renders.

## Risks & Dependencies

- **GLM 5.1 API reliability**: If the API is slow or rate-limited during demo, the forecast could take too long. Mitigation: have a fallback model ID ready, use `MODEL_NAME` env var.
- **Browserbase free tier limits**: 100 min should be enough, but aggressive browsing during testing could exhaust it. Mitigation: mock browser tools during development, only use real Browserbase for integration testing and demo.
- **GLM 5.1 tool-calling quality**: Model may not reliably invoke tools in the expected format. Mitigation: robust parsing of tool calls, fallback to text-only reasoning if tool calls malform.
- **24-hour timeline**: Tight. Mitigation: Units 1-5 are backend (one person), Units 1+6-7 are frontend (another person), Unit 8 is joint. Parallel work is feasible.

## Team Parallelization Guide

The implementation units are designed for parallel team execution:

| Person A (Backend)     | Person B (Frontend)     |
|------------------------|-------------------------|
| Unit 1 (backend half)  | Unit 1 (frontend half)  |
| Unit 2 (GLM client)    | Unit 6 (Chat UI)        |
| Unit 3 (Browser tools) | Unit 7 (Agent panels)   |
| Unit 4 (Bull/Bear)     | ↑ (can use mock SSE)    |
| Unit 5 (Orchestrator)  | ↑ (connect to real API) |
| Unit 8 (joint)         | Unit 8 (joint)          |

Frontend can develop against mock SSE events while backend is being built.

## Sources & References

- **Origin document:** [docs/brainstorms/2026-04-10-cortexflow-agentic-forecasting-requirements.md](docs/brainstorms/2026-04-10-cortexflow-agentic-forecasting-requirements.md)
- GLM API docs: `https://open.bigmodel.cn` (verify model ID at hackathon start)
- Browserbase docs: `https://docs.browserbase.com`
- sse-starlette: `https://github.com/sysid/sse-starlette`
- @microsoft/fetch-event-source: `https://github.com/Azure/fetch-event-source`
