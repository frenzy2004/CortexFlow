# ForkCast

ForkCast is a lightweight ASEAN merchant decision app for expansion planning. It compares three strategic paths, adds quantified 90-day forecasts, scores cognitive load, stress-tests each path, and finishes with a judge-friendly recommendation.

## What ships now

- **Demo mode**: a committed batik seller benchmark replay that always streams end-to-end for reliable judging
- **Live mode**: the existing 3-world pipeline with one analysis call per world
- **Forecast safety**: live TimesFM is optional; the app falls back to prepared JSON or deterministic statistical forecasts
- **Sponsor-visible workflow**: live calls run through GMI Cloud APIs, with GLM-backed world analysis at the core
- **Hackathon UI**: batik-first landing experience, progressive world reveal, CLI breakdowns, stress tests, and a final winner table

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

- **Demo**: recommended for presentations; replays the committed batik benchmark scenario and always completes
- **Live**: runs the current decomposition -> 3 world analyses -> CLI scoring -> synthesis flow; if upstream model calls fail, the API automatically switches to the benchmark replay

## Hackathon fit

- **Product form**: lightweight app for ASEAN merchant decision-making
- **GMI Cloud usage**: the live reasoning pipeline is routed through GMI Cloud APIs
- **GLM usage**: world analysis calls use GLM via GMI Cloud
- **Roadshow safety**: demo mode is intentionally precomputed so the story remains reliable on stage

## Environment variables

### Backend

| Variable | Description |
| --- | --- |
| `ZAI_API_KEY` | Key used for decomposition, CLI scoring, and synthesis |
| `GMI_API_KEY` | Key used for world analysis calls |
| `HF_TOKEN` | Optional Hugging Face token for live TimesFM model download |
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

## Demo flow

Use the batik preset in Demo mode for the safest judge run. The script lives in [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).
