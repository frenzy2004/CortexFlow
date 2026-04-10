# CortexFlow — Setup Guide

## Prerequisites

- Python 3.10+
- Node.js 18+
- GLM 5.1 API key (from open.bigmodel.cn)
- Browserbase account + API key (from browserbase.com)

## Backend Setup

```bash
cd backend

# 1. Install dependencies
pip install -r requirements.txt
playwright install chromium

# 2. Configure API keys
cp .env.example .env
# Edit .env and fill in:
#   GLM_API_KEY=your_zhipu_api_key
#   GLM_MODEL_NAME=glm-4-plus   # or the correct model ID for GLM 5.1
#   BROWSERBASE_API_KEY=your_browserbase_api_key
#   BROWSERBASE_PROJECT_ID=your_project_id

# 3. Start the server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## Frontend Setup

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

Open http://localhost:3000

## Verifying GLM Model Name

At hackathon time, check the correct model ID at https://open.bigmodel.cn — it may be `glm-5-plus`, `glm-5`, or similar. Update `GLM_MODEL_NAME` in `backend/.env`.

## Demo Questions

Try these for impressive results:
- "Will Shopee's GMV in Vietnam grow >20% this quarter?"
- "Is TikTok Shop poised to overtake Lazada in Thailand by end of 2026?"
- "Will SEA cross-border e-commerce tariff reforms boost Shopify merchants?"

## Architecture

```
User → Next.js (port 3000) → FastAPI (port 8000) → GLM 5.1 + Browserbase
                                      ↓
                              SSE stream back to UI
                         (Bull agent | Bear agent | Synthesizer)
```
