# ForkCast

ForkCast is a lightweight ASEAN merchant decision copilot for expansion planning. The current build uses a split-cockpit chat interface: chat and inputs on the left, live decision intelligence on the right.

## What ships now

- **Live Chat Copilot**: chat-driven workflow with GLM-primary reasoning, DeepSeek backup, and bounded multi-agent orchestration
- **Benchmark Replay**: a committed batik seller replay that is explicit, judge-safe, and separate from live mode
- **Live sales input**: paste CSV or spreadsheet-style sales history directly into the chat
- **No-CSV path**: load committed starter sample datasets for immediate testing
- **Business observability**: extracted variables, agent trace, evidence citations, and forecast quality appear in the cockpit
- **Forecast safety**: TimesFM remains optional; live sessions use truthful premium labels such as `Live market baseline` or `Live market estimate`

## Quick start

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
copy .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Modes

- **Live**: the primary experience. ForkCast keeps the UI visibly live even when it needs to rely on a baseline forecast or backup reasoning model.
- **Benchmark Replay**: the stage-ready walkthrough of the batik seller scenario. This mode is explicit and never silently triggered from a live click.

## Hackathon fit

- **Product form**: lightweight productivity app for ASEAN merchant decision-making
- **GMI Cloud usage**: the live reasoning pipeline is routed through GMI Cloud
- **GLM usage**: live orchestration prefers GLM-5.1 first, with DeepSeek as the fallback route
- **Exa usage**: live sessions can pull real-time research, citations, and freshness metadata
- **Roadshow safety**: Benchmark Replay is intentionally precomputed so the story remains reliable on stage

## Environment variables

### Backend

| Variable | Description |
| --- | --- |
| `ZAI_API_KEY` | Backup reasoning route, currently used for DeepSeek fallback |
| `GMI_API_KEY` | Primary reasoning route for GLM calls via GMI Cloud |
| `HF_TOKEN` | Optional Hugging Face token for live TimesFM model download |
| `EXA_API_KEY` | Optional Exa key for live web research and citations |
| `PRIMARY_REASONING_MODEL` | Defaults to `glm-5.1` |
| `BACKUP_REASONING_MODEL` | Defaults to `deepseek-ai/DeepSeek-V3.2` |
| `WORLD_REASONING_MODEL` | Optional override for world-agent analysis |
| `CORS_ORIGINS` | Comma-separated extra frontend origins, such as your Vercel deployment |

### Frontend

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL for the FastAPI backend |

## Deployment notes

### Frontend on Vercel

- Deploy the `frontend/` directory as the project root
- Set `NEXT_PUBLIC_API_URL` to the deployed backend URL
- `next.config.ts` already pins Turbopack root to the frontend directory

### Backend on Railway

- Deploy the `backend/` directory
- Start command: `uvicorn app:app --host 0.0.0.0 --port $PORT`
- Add `CORS_ORIGINS=https://your-frontend.vercel.app`

## API surface

- `POST /api/chat`: primary SSE endpoint for the split-cockpit copilot
- `POST /api/simulate`: legacy simulation flow kept for backward compatibility
- `GET /api/sample-datasets`: metadata for the committed starter datasets
- `GET /api/health`: deployment health and configured sample dataset list

## Judge flow

Use the batik preset in **Benchmark Replay** for the safest judge run, then switch to **Live** to show pasted sales input or sample-data facilitation. The script lives in [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).
