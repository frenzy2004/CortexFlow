# ForkCast: Parallel Futures Decision Simulator

A decision simulation engine for SEA cross-border e-commerce that creates three parallel futures, each analyzed from four stakeholder perspectives, grounded in quantitative time-series forecasts, and scored by a cognitive load index.

## Architecture

- **Backend**: Python FastAPI with SSE streaming, GMI Cloud LLM integration, TimesFM 2.5 forecasting
- **Frontend**: Next.js 14 with Tailwind CSS and Recharts

## Quick Start

### Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
# Copy .env.example to .env and fill in your API keys
uvicorn app:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Description |
|---|---|
| `GMI_API_KEY` | GMI Cloud API key |
| `HF_TOKEN` | HuggingFace token for TimesFM model download |

## Pipeline

1. **Decompose** (DeepSeek-V3.2 via GMI Cloud) — Extract business variables, generate 3 world configurations
2. **Analyze Worlds** (GMI Cloud GLM-5) — 3 parallel calls, each producing 4-perspective analysis
3. **Score Cognitive Load** (DeepSeek-V3.2 via GMI Cloud) — 8-dimension scoring per world (0-100 CLI)
4. **Synthesize** (DeepSeek-V3.2 via GMI Cloud) — Final recommendation combining analyses, forecasts, and scores
