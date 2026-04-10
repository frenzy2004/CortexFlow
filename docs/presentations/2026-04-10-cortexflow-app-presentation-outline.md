---
date: 2026-04-10
topic: cortexflow-app-presentation
audience: hackathon-judges
---

# CortexFlow App Presentation Outline

## Goal

Present CortexFlow as a demo-friendly agentic forecasting app that makes GLM 5.1's tool-calling, reasoning, and multi-agent orchestration visible through a live SEA e-commerce forecasting workflow.

## Suggested Deck Length

- 8 to 12 slides
- 5 to 7 minutes for pitch + 2 to 3 minutes for live demo

## Slide 1: Title

**Title:** CortexFlow: Agentic Forecasting for SEA E-Commerce

**Subtitle options:**
- Multi-agent forecasting powered by GLM 5.1
- Where Bull, Bear, and Synthesizer agents debate in real time

**Talk track:**
- CortexFlow is a chat-based forecasting app built for the GLM hackathon.
- It turns model reasoning into something visible, interactive, and judge-friendly.

## Slide 2: The Problem

**Title:** Forecasting Is High Value but Usually Opaque

**Key points:**
- Business teams need better answers to uncertain market questions.
- Most AI demos give a final answer but hide the research and reasoning process.
- Hackathon judges want to see clear tool use, agent coordination, and real product value.

**Talk track:**
- The gap is not just prediction quality.
- The gap is visibility, trust, and demo clarity.

## Slide 3: Our Solution

**Title:** CortexFlow Makes Forecasting Agentic and Explainable

**Key points:**
- Users ask natural-language forecasting questions in a chat interface.
- A Bull agent builds the upside case.
- A Bear agent builds the downside case.
- A Synthesizer agent weighs both sides and outputs a final forecast with confidence.

**Talk track:**
- Instead of one hidden model response, we show a structured multi-agent debate.

## Slide 4: What the User Experiences

**Title:** From Question to Forecast in One Flow

**Example prompt:**
- "Will Shopee's GMV in Vietnam grow more than 20% this quarter?"

**Flow:**
1. User submits a forecasting question.
2. Bull and Bear agents research in parallel.
3. The UI streams their reasoning, tool calls, and browser actions live.
4. The Synthesizer produces the final verdict, probability, confidence, and summary.

**Talk track:**
- The product feels like ChatGPT on the surface, but underneath it is a visible forecasting system.

## Slide 5: Why It Stands Out

**Title:** Why CortexFlow Is Compelling

**Key points:**
- Visible chain of reasoning instead of black-box output
- Multi-agent debate creates a strong narrative for judges
- Browser action log with screenshots makes tool use tangible
- SEA e-commerce focus gives the demo a concrete and relevant business domain

**Talk track:**
- This is not just an LLM wrapper.
- It is a productized view of agent collaboration.

## Slide 6: Live Demo Story

**Title:** Demo Walkthrough

**Suggested sequence:**
1. Ask a high-stakes e-commerce forecasting question.
2. Show Bull and Bear progressing simultaneously.
3. Expand a few reasoning and tool-call steps.
4. Highlight browser screenshots and extracted evidence.
5. Land on the final synthesized forecast and confidence score.

**Talk track:**
- The goal of the demo is to let judges watch research, conflict, and synthesis happen in real time.

## Slide 7: How It Works

**Title:** Agent Workflow

**Key points:**
- GLM 5.1 drives agent reasoning and tool calling
- Research agents use search and browser tools to gather evidence
- Events stream from backend to frontend via SSE
- The frontend renders each agent as a distinct live panel

**Simple framing:**
- Think
- Call tools
- Gather evidence
- Debate
- Synthesize

## Slide 8: Technical Architecture

**Title:** Fast, Visible, Modular

**Architecture points:**
- Frontend: Next.js chat UI
- Backend: FastAPI orchestration layer
- Model layer: GLM 5.1 via OpenAI-compatible API
- Research layer: Browserbase for browsing, screenshots, and session support
- Streaming layer: Server-Sent Events for real-time agent updates

**Talk track:**
- We chose a stack that is fast to build, easy to demo, and strong for live streaming UX.

## Slide 9: Why GLM 5.1 Matters Here

**Title:** GLM 5.1 Is the Engine Behind the Experience

**Key points:**
- Tool-calling enables agents to move beyond text-only answers
- Streaming makes the reasoning process feel alive
- Multi-step orchestration shows more than a single completion
- The app is designed to make GLM capabilities visible, not hidden

**Talk track:**
- CortexFlow is a showcase for agentic model behavior in a product context.

## Slide 10: Differentiation

**Title:** What Makes CortexFlow Different

**Key points:**
- Not just chat: it is structured forecasting
- Not just one agent: it is adversarial reasoning plus synthesis
- Not just text output: it includes action logs and visual evidence
- Not just a prototype concept: it maps cleanly to real business decision workflows

## Slide 11: Vision and Use Cases

**Title:** Where This Can Go Next

**Use cases:**
- Market expansion forecasting
- Competitive intelligence
- Demand and GMV scenario analysis
- Internal decision support for operators and investors

**Future extensions:**
- Saved forecast histories
- Source comparison and citation views
- Industry-specific agent packs
- Team collaboration and review workflows

## Slide 12: Closing

**Title:** CortexFlow Turns AI Reasoning Into a Product Experience

**Closing message:**
- CortexFlow makes forecasting interactive, explainable, and demo-ready.
- It shows how GLM 5.1 can power visible multi-agent workflows, not just hidden completions.
- We are not only answering questions. We are showing how answers are built.

## Optional Backup Slides

### Backup A: Why Bull vs. Bear?

- Easy for judges to understand immediately
- Strong visual contrast in the UI
- Creates productive tension before synthesis

### Backup B: Scope Strategy

- Focused on demo quality over production complexity
- No auth, persistence, or multi-user features
- Optimized for a strong end-to-end hackathon story

### Backup C: Suggested Demo Questions

- Will Shopee's GMV in Vietnam grow more than 20% this quarter?
- Will cross-border beauty demand in SEA outperform last quarter?
- Will Lazada gain share in a specific SEA market over the next 6 months?

## Presenter Notes

- Keep the core story simple: question, debate, evidence, synthesis.
- Spend more time on what judges can see than on infrastructure depth.
- If time is short, compress Slides 7 to 10 into one "How it works" slide.
- If the live demo is risky, use screenshots and walk through the same flow.
