---
date: 2026-04-10
topic: cortexflow-agentic-forecasting
---

# CortexFlow: Agentic Forecasting App for GLM Hackathon

## Problem Frame

Hackathon participants need to showcase GLM 5.1's tool-calling capabilities in a compelling, demo-friendly application. CortexFlow is a ChatGPT-like web app that uses a multi-agent debate/ensemble architecture to produce SEA cross-border e-commerce forecasts — making GLM 5.1's agentic capabilities visible and tangible to judges.

Inspired by MiroFish's prediction market approach, adapted for SEA e-commerce scenarios.

## Requirements

- R1. **Chat interface** — ChatGPT-like conversational UI where users ask forecasting questions about SEA e-commerce (e.g., "Will Shopee's GMV in Vietnam grow >20% this quarter?")
- R2. **Visible chain-of-thought** — Each agent step displays its reasoning, actions, and tool calls in expandable UI blocks so judges can see GLM 5.1 thinking
- R3. **Multi-agent debate/ensemble** — Bull agent (optimistic) and Bear agent (pessimistic) independently research and argue their positions, then a Synthesizer agent weighs the evidence and produces a final forecast with confidence score
- R4. **Parallel agent execution** — Research agents run concurrently, with the UI showing all active agents and their progress simultaneously
- R5. **Browser action log with thumbnails** — When agents browse the web, display a log of actions (navigated to X, extracted Y) with thumbnail screenshots from the browser session
- R6. **Web research via Browserbase** — Agents use Browserbase (or similar managed browser service) for web research, getting session recordings and screenshots with minimal infra
- R7. **GLM 5.1 as primary model** — All agent orchestration and reasoning uses GLM 5.1 to showcase its tool-calling capabilities
- R8. **SSE streaming** — Real-time streaming of agent progress from backend to frontend via Server-Sent Events

## Success Criteria

- Judges can ask a SEA e-commerce forecasting question and see multiple agents visibly researching, debating, and synthesizing a forecast
- The tool-calling chain (search, browse, analyze, debate) is clearly visible in the UI
- The app feels responsive and polished despite the complexity underneath
- Demo completes a full forecast cycle within ~2-3 minutes

## Scope Boundaries

- **Not building** a real prediction market or betting system
- **Not building** user auth, persistence, or multi-user support
- **Not building** live browser streaming (VNC/noVNC) — action log with thumbnails is sufficient
- **Not building** historical accuracy tracking or backtesting
- **Not integrating** TimesFM or other statistical forecasting models (unlike ForkCast) — pure LLM-driven forecasting
- **Demo-quality** — optimized for a 24-hour hackathon, not production durability

## Key Decisions

- **Bull vs. Bear debate (2 + synthesizer)**: Clean narrative structure, visually compelling, feasible in 24 hours. More agents would add API cost and build time without proportional demo impact.
- **Multi-agent debate over single orchestrator**: More impressive for demo, showcases GLM 5.1's reasoning depth. Team size makes this feasible in 24 hours.
- **FastAPI + Next.js stack**: Proven from ForkCast, fastest path to a working app.
- **Browserbase over raw Playwright**: Reduces infra burden, provides screenshots/recordings out of the box.
- **Action log over live browser**: Best effort-to-impact ratio for 24 hours.
- **SEA e-commerce domain**: Leverages ForkCast domain expertise, gives concrete demo scenarios.

## Dependencies / Assumptions

- GLM 5.1 API access with tool-calling support is available and reliable
- Browserbase (or equivalent) free tier is sufficient for hackathon demo
- Team can split frontend (Next.js chat UI) and backend (FastAPI agent orchestration) work in parallel

## Outstanding Questions

### Deferred to Planning

- [Affects R6][Needs research] Browserbase vs. alternatives (Hyperbrowser, Steel) — which has the best free tier and screenshot API for hackathon use?
- [Affects R7][Needs research] GLM 5.1 API format for tool-calling — what's the exact schema for function definitions and tool responses?
- [Affects R2][Technical] How to structure the SSE event types to support parallel agent streams in the frontend
- [Affects R5][Technical] Browserbase screenshot capture frequency and thumbnail generation approach

## Next Steps

→ `/ce:plan` for structured implementation planning
