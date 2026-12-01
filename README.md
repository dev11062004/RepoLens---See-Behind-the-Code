# RepoLens — See Behind the Code

Full-stack repository intelligence, commit story narration, contributor analytics, pgvector RAG Q&A, `gitingest` codebase extraction, and AI developer onboarding platform.

## Project Structure

- `backend/` — Express 5 + TypeScript API, Prisma + PostgreSQL (`pgvector`), GitHub API miner, Gemini/Ollama LLM orchestrator, and Python `gitingest` bridge.
- `frontend/` — Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + Base UI web workbench.
- `OCEANLAB_PROJECT_CONTEXT.md` — Detailed technical architecture, API contracts, schema, and setup reference.

## Key Capabilities

- **Repository Story & Phases (`POST /api/analyze`)**: Classifies commits, scores commit quality, detects engineering phases & milestones, and synthesizes documentary narratives with per-user PostgreSQL caching and staleness detection.
- **52-Week Activity Heatmap (`GET /api/heatmap/:owner/:repo`)**: Contribution calendar grid with active days, longest/current streaks, and peak cadence stats.
- **Contributor Deep Profiles (`POST /api/contributors/profile`)**: Filterable by date range, branch, path, merge commits, and minimum lines changed, with impact scores and commit summaries.
- **RAG Repository Q&A (`POST /api/qa`)**: Vector similarity search (`pgvector` `match_embeddings`) over indexed commit summaries, phases, contributors, and milestones.
- **Digest & README Studio (`POST /api/ingest/fetch`, `POST /api/ingest/readme`)**: Bounded `gitingest` extraction with include/exclude patterns and structured `README.md` generation.
- **Developer Onboarding Guides (`POST /api/onboard`)**: Role-tailored onboarding guides combining stored analysis, RAG chunks, and repo tree.
- **Pipeline Preview (`POST /api/analyze/preview`)**: Inspects all 9 deterministic processing steps and exact LLM prompt without calling the model.

## Local Setup

### Prerequisites
- Node.js 20+ and npm 10+
- Python 3.10+ with `gitingest` (`pip install -r backend/requirements.txt`)
- PostgreSQL 14+ with `pgvector` (e.g., Supabase Free Tier)

### 1. Backend (`:4000`)
```bash
cd backend
cp .env.example .env
# Fill in DATABASE_URL, DIRECT_URL, GITHUB_TOKEN, GEMINI_API_KEY, AUTH_JWT_SECRET, SUPABASE_URL, SUPABASE_ANON_KEY, RESEND_API_KEY
npm install
pip install -r requirements.txt
npx prisma migrate deploy
npx prisma generate
npm run dev
```

### 2. Frontend (`:3000`)
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.
