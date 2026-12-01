# RepoLens Web (`frontend/`)

Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + Base UI workbench for **RepoLens**.

## Key Routes

- `/` — Landing overview, live backend health & GitHub API quota telemetry, and quick repository launcher
- `/login`, `/signup` — JWT authentication and email-verification callback handling
- `/workspace` — Protected repository intelligence workbench:
  - **Saved Analyses** (`GET /api/history`) with staleness detection & force refresh (`POST /api/analyze/refresh`)
  - **Overview & Story** (`POST /api/analyze`) — repo metadata, commit quality score, type breakdown, narrative chapters, phases, milestones & tags
  - **Activity Heatmap** (`GET /api/heatmap/:owner/:repo`) — 52-week × 7-day interactive grid & streak analytics
  - **Contributors** (`POST /api/contributors/profile`) — date range, branch, path, merge, and line-threshold filters + impact breakdown
  - **Repo Q&A** (`POST /api/qa`) — pgvector RAG chat with 500-char limit & 5-turn rolling history
  - **Digest & README** (`POST /api/ingest/fetch`, `POST /api/ingest/readme`) — `gitingest` tree/content extraction & Markdown README generator
  - **Onboarding** (`POST /api/onboard`) — role-tailored developer onboarding guide generator
  - **Pipeline Preview** (`POST /api/analyze/preview`) — 9-step deterministic telemetry & LLM prompt inspector

## Local Development

```bash
cp .env.example .env.local
npm install
npm run dev
```

Runs on `http://localhost:3000` and targets `NEXT_PUBLIC_API_URL` (`http://localhost:4000` by default).

## Quality Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```
