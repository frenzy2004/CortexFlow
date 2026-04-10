# ForkCast: Parallel Futures Decision Simulator

A decision simulation engine for SEA cross-border e-commerce that creates three parallel futures, each analyzed from four stakeholder perspectives, grounded in quantitative time-series forecasts, and scored by a cognitive load index.

## Architecture

- **Backend**: Python FastAPI with SSE streaming, dual GLM API integration (Z.ai + GMI Cloud), TimesFM 2.5 forecasting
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
| `ZAI_API_KEY` | Z.ai API key for GLM-5.1 |
| `GMI_API_KEY` | GMI Cloud API key |
| `HF_TOKEN` | HuggingFace token for TimesFM model download |

## Pipeline

1. **Decompose** (Z.ai GLM-5.1) — Extract business variables, generate 3 world configurations
2. **Analyze Worlds** (GMI Cloud GLM-5) — 3 parallel calls, each producing 4-perspective analysis
3. **Score Cognitive Load** (Z.ai GLM-5.1) — 8-dimension scoring per world (0-100 CLI)
4. **Synthesize** (Z.ai GLM-5.1) — Final recommendation combining analyses, forecasts, and scores
