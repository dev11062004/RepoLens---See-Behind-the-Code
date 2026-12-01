# OceanLab X Charusat — Complete Project Context

This document provides complete architectural, API, database, frontend, and operational context for **OceanLab**, an AI-powered GitHub repository intelligence, analytics, RAG Q&A, and developer onboarding platform.

---

## 1. Workspace Layout

| Component | Path | Purpose |
| --- | --- | --- |
| **Backend** | `E:\Oceanlab_X_Charusat_backend` | Express 5 + TypeScript API, Prisma + PostgreSQL (`pgvector`), GitHub miner, LLM orchestrator (Gemini/Ollama), Python `gitingest` bridge |
| **Frontend** | `E:\Oceanlab_X_Charusat_frontend` | Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + `@base-ui/react` web application |
| **UI Reference** | `E:\chatdeck-v1.0.0naked` | Original static landing template used as the visual/component baseline for the frontend (kept untouched) |

---

## 2. System Architecture

```text
[Next.js Frontend :3000]  ──(HTTP JSON + Bearer JWT)──▶  [Express Backend :4000]
                                                               │
          ┌────────────────────┬───────────────────────────────┼──────────────────────┐
          ▼                    ▼                               ▼                      ▼
 [PostgreSQL / Supabase]  [GitHub REST API]         [Gemini / Ollama LLM]    [Python gitingest]
 - app_users              - repo metadata           - narrative story        - scripts/gitingest_runner.py
 - analyses (JSON)        - commits & diffs         - contributor summaries  - repo tree & digest
 - embeddings (768-d      - contributors & tags     - RAG QA & embeddings    - README / onboarding input
   pgvector + RPC)                                  - README & onboarding
```

---

## 3. Backend (`E:\Oceanlab_X_Charusat_backend`)

### 3.1 Tech Stack & Scripts (`package.json`)
- **Runtime**: Node.js (`v26.13.1` on host), Express `5.3.0`, TypeScript `5.9.3` (`tsconfig.json` compiles `src/` → `dist/`).
- **ORM / DB**: Prisma `5.22.0` (`@prisma/client`), PostgreSQL on Supabase with `pgvector`.
- **LLM & Embeddings**: `@google/generative-ai` (`0.24.1`) and optional local Ollama HTTP adapter.
- **Python Bridge**: Python `3.14.7` (`D:\python.exe`) with `gitingest` (`requirements.txt`).
- **Scripts**:
  - `npm run dev` — `nodemon --watch src --ext ts --exec ts-node src/index.ts`
  - `npm run build` — `tsc`
  - `npm run start` — `node dist/index.js`
  - `npm run python-deps` — `python3 -m pip install -r requirements.txt`
  - `npm run build:render` — installs Python deps + npm deps + builds TypeScript
- **Windows Note**: PowerShell execution policy blocks `npm.ps1`/`npx.ps1`; use `npm.cmd` and `npx.cmd` in PowerShell.

### 3.2 Directory Structure
```text
E:\Oceanlab_X_Charusat_backend\
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│       ├── 20260310173714_init/migration.sql
│       ├── 20260403123000_add_user_scoped_analysis/migration.sql
│       ├── 20260404000000_add_rag_embeddings/migration.sql
│       └── 20260404013000_fix_match_embeddings_permissions/migration.sql
├── scripts/
│   └── gitingest_runner.py
└── src/
    ├── index.ts                      # Express entry point, CORS, /health routes, DB init
    ├── db/
    │   ├── client.ts                 # Prisma singleton, testConnection(), ensureAuthTables()
    │   ├── authQueries.ts            # Raw SQL queries on app_users
    │   └── queries.ts                # Prisma queries on analyses + triggers ragService.indexAnalysis
    ├── middleware/
    │   ├── auth.ts                   # JWT sign/verify (requireAuth, getAuthUserId)
    │   └── errorHandler.ts           # Maps error codes to HTTP status & ErrorResponse JSON
    ├── routes/
    │   ├── auth.ts                   # /api/auth/*
    │   ├── analyze.ts                # /api/analyze*, /api/history, /api/heatmap/*, /api/contributors/profile, /api/status, /api/health
    │   ├── qa.ts                     # /api/qa
    │   ├── ingest.ts                 # /api/ingest/fetch, /api/ingest/readme
    │   └── onboard.ts                # /api/onboard
    ├── services/
    │   ├── githubClient.ts           # Axios GitHub client + rateLimit status
    │   ├── repoFetcher.ts            # Repo meta, contributors, tags
    │   ├── commitFetcher.ts          # Commit metadata, significant commit selection, diffs
    │   ├── commitAnalyzer.ts         # Commit classification, quality scoring, contributor normalization
    │   ├── phaseDetector.ts          # Algorithmic development phase clustering
    │   ├── milestoneDetector.ts      # Milestone extraction
    │   ├── contributorAnalyzer.ts    # Deep contributor profile + impact scoring
    │   ├── ragService.ts             # Chunk builder, 768-dim Gemini embeddings, pgvector match_embeddings
    │   ├── readmeGenerator.ts        # Generates README.md from gitingest digest
    │   ├── onboardingPrompt.ts       # Builds onboarding guide prompt from analysis + digest + RAG
    │   ├── mailer.ts                 # Resend email helper
    │   └── llm/
    │       ├── index.ts              # Primary/secondary LLM provider with circuit breaker
    │       ├── prompt.ts             # Narrative prompt builder
    │       └── adapters/
    │           ├── gemini.ts
    │           └── ollama.ts
    ├── types/
    │   ├── index.ts                  # Shared API & domain interfaces
    │   └── auth.ts                   # AuthUser, AuthSession
    └── utils/
        ├── botFilter.ts
        ├── cache.ts
        ├── gitingestFetcher.ts       # Spawns Python gitingest_runner.py (cross-platform lookup + GITINGEST_PYTHON_BIN)
        ├── stalenessChecker.ts       # Compares stored commit count vs GitHub HEAD
        └── urlParser.ts              # Parses GitHub owner/repo URLs
```

### 3.3 Database Schema (PostgreSQL + Prisma + `pgvector`)
1. **`app_users`** (`User` model in `schema.prisma`, also auto-ensured on startup by `ensureAuthTables()`):
   - `id` (TEXT PK), `email` (TEXT UNIQUE), `password_hash` (TEXT), `email_verified` (BOOLEAN, default `false`), `created_at`, `updated_at`.
   - Note: In `src/routes/auth.ts`, email verification check during signup/login is currently bypassed for development (`emailVerified` is set to `true` on signup).
2. **`analyses`** (`Analysis` model in `schema.prisma`):
   - `id` (INT autoincrement PK), `user_id` (TEXT), `owner` (TEXT), `repo` (TEXT), `full_name` (TEXT), `analyzed_at` (TIMESTAMP), `commit_count` (INT), `repo_meta` (JSONB), `summary` (JSONB), `narrative` (JSONB).
   - Unique constraint: `@@unique([userId, owner, repo])`.
3. **`embeddings`** (created by migration `20260404000000_add_rag_embeddings`, outside Prisma models):
   - `id` (BIGSERIAL PK), `user_id`, `owner`, `repo`, `chunk_type`, `chunk_text`, `embedding` (`VECTOR(768)`), `metadata` (JSONB), `created_at`.
   - Indexed with `ivfflat (embedding vector_cosine_ops)` and queried via SQL function `match_embeddings(query_embedding, match_count, p_user_id, p_owner, p_repo)`.

### 3.4 Authentication Mechanism
- Protected routes use `requireAuth` (`src/middleware/auth.ts`), which verifies a **Bearer JWT** signed with `AUTH_JWT_SECRET` (`{ sub: userId, email }`).
- Although `@supabase/supabase-js` and `SUPABASE_URL`/`SUPABASE_ANON_KEY` exist in `.env`, current authentication in `routes/auth.ts` issues and verifies custom JWTs against `app_users` in PostgreSQL.

### 3.5 Complete Backend API Reference
Base URL: `http://localhost:4000` (CORS origin controlled by `FRONTEND_URL`, currently `http://localhost:3000`).

#### Public Routes
- `GET /health`, `GET /healthz`, `GET /api/healthcheck` → `{ success: true, status: "ok", service: "backend", timestamp }`
- `GET /api/health` → `{ success: true, status: "ok", timestamp }`
- `GET /api/status` → `{ success: true, rateLimit: { limit, remaining, resetAt, isLow } }`

#### Auth Routes (`/api/auth/*`)
- `POST /api/auth/signup` — Body: `{ email, password }` (`password.length >= 6`) → `{ success: true, session: { accessToken, user: { id, email } } }`
- `POST /api/auth/login` — Body: `{ email, password }` → `{ success: true, session: { accessToken, user: { id, email } } }`
- `POST /api/auth/logout` → `{ success: true }`
- `GET /api/auth/me` *(Auth)* → `{ success: true, user: { id, email } }`
- `GET /api/auth/verify-email?token=...&redirect=...` → Redirects to `${FRONTEND_URL}/login?email_verified=true&access_token=...` or `?verification=failed`.

#### Analysis, History, Heatmap & Contributors *(Auth Required)*
- `POST /api/analyze` — Body: `{ repoUrl }` → Returns cached `AnalysisResponse` if stored for `(userId, owner, repo)` with `staleness`, or runs full GitHub mining (`MIN_COMMITS_REQUIRED=10`, `MAX_COMMITS_TO_FETCH=1000`), generates `narrative`, saves to DB, and asynchronously indexes RAG embeddings.
- `POST /api/analyze/refresh` — Body: `{ repoUrl }` → Deletes stored analysis for `(userId, owner, repo)` and re-runs full analysis.
- `POST /api/analyze/preview` — Body: `{ repoUrl }` → Runs the 9 deterministic analysis steps without calling the LLM; returns `{ success: true, _description, pipeline, summary, llmPrompt }`.
- `GET /api/history` → `{ success: true, history: HistoryItem[] }` ordered by `analyzedAt` desc.
- `GET /api/heatmap/:owner/:repo` → Requires stored analysis; returns `HeatmapResponse` (`weeks` [52 × 7 days with `date`, `count`, `level` 0–4], `stats`, `year`, `owner`, `repo`).
- `POST /api/contributors/profile` — Body: `{ repoUrl, login, filters?: AnalysisFilters }` → Returns `{ success: true, profile: ContributorProfile }` (`overallImpactScore`, `primaryWorkAreas`, `specializations`, `peakActivityPeriod`, `commitFrequency`, `aiContributorSummary`, `commits: CommitDetail[]`).

#### RAG Q&A, Ingest & Onboarding *(Auth Required)*
- `POST /api/qa` — Body: `{ owner, repo, question, history: QAMessage[] }` (`question <= 500 chars`, `history` uses last 5 turns; requires stored analysis) → `{ success: true, answer, timestamp }`.
- `POST /api/ingest/fetch` — Body: `{ repoUrl, options?: { includePatterns?: string[], excludePatterns?: string[], maxFileSize?: number } }` → Spawns `scripts/gitingest_runner.py` → `{ success: true, digest: { summary, tree, content } }`.
- `POST /api/ingest/readme` — Body: `{ repoUrl, digest? }` → Uses provided `digest` or fetches one (`maxFileSize: 51200`), generates Markdown README → `{ success: true, readme, digest }`.
- `POST /api/onboard` — Body: `{ repoUrl, options?: { roleHint?: string } }` (requires stored analysis) → Fetches lightweight digest (`maxFileSize: 1024`), retrieves up to 15 RAG chunks, generates Markdown guide → `{ success: true, guide, repoFullName, generatedAt, fromStoredAnalysis: true }`.

#### Standard Error Format (`errorHandler.ts`)
All errors return `{ success: false, error: string, code: string }`. Notable error codes:
`INVALID_URL` (400), `TOO_FEW_COMMITS` (400), `AUTH_INVALID_INPUT` (400), `AUTH_WEAK_PASSWORD` (400), `AUTH_REQUIRED` (401), `AUTH_INVALID` (401), `AUTH_INVALID_CREDENTIALS` (401), `GEMINI_BAD_KEY` (401), `BAD_TOKEN` (401), `REPO_NOT_FOUND` (404), `NOT_FOUND` (404), `AUTH_EMAIL_IN_USE` (409), `PAYLOAD_TOO_LARGE` (413), `RATE_LIMITED` (429), `GEMINI_QUOTA_EXCEEDED` (429), `QA_QUOTA_EXCEEDED` (429), `GEMINI_UNAVAILABLE` (503), `QA_GENERATION_UNAVAILABLE` (503).

### 3.6 Environment Variables (`E:\Oceanlab_X_Charusat_backend\.env`)
Keys configured (do not commit/expose real values):
- Core: `PORT` (`4000`), `FRONTEND_URL` (`http://localhost:3000`), `BACKEND_URL` (`http://localhost:4000`), `REQUEST_BODY_LIMIT` (`8mb`)
- Database: `DATABASE_URL`, `DIRECT_URL` (Supabase project `hoanzcuyefacffamrtqe`, region `ap-northeast-1`, all 4 Prisma migrations applied)
- Auth & Mail: `AUTH_JWT_SECRET`, `AUTH_JWT_EXPIRES_IN`, `AUTH_VERIFY_EXPIRES_IN`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`
- External APIs & LLM: `GITHUB_TOKEN`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `LLM_PROVIDER`, `LLM_MAX_FAILURES`, `LLM_COOLDOWN_MS`
- Analysis & Bridge: `GITINGEST_PYTHON_BIN` (`D:\python.exe`), `CACHE_TTL_SECONDS`, `MAX_COMMITS_TO_FETCH`, `MAX_DETAILED_COMMITS`, `MIN_COMMITS_REQUIRED`

---

## 4. Frontend (`E:\Oceanlab_X_Charusat_frontend`)

### 4.1 Tech Stack & Scripts (`package.json`)
- **Framework**: Next.js `16.4.6` (App Router, Turbopack), React `19.2.4`, TypeScript `5`.
- **Styling & UI**: Tailwind CSS `v4` (`@tailwindcss/postcss`, `tw-animate-css`, `shadcn/tailwind.css`), `@base-ui/react` (`1.6.0`), `lucide-react`, `motion`, `react-markdown` + `remark-gfm`.
- **Theme**: Light/Dark mode via `.dark` class + `AnimatedThemeToggler` (persists to `localStorage.getItem("theme")`, View Transitions API with safe fallback).
- **Env**: `.env.local` sets `NEXT_PUBLIC_API_URL=http://localhost:4000`.
- **Scripts**:
  - `npm run dev` — `next dev -p 3000`
  - `npm run build` — `next build`
  - `npm run start` — `next start -p 3000`
  - `npm run lint` — `eslint`

### 4.2 Directory Structure
```text
E:\Oceanlab_X_Charusat_frontend\
├── .env.local
├── next.config.ts                    # Allows remote images from avatars.githubusercontent.com & github.com
├── app/
│   ├── globals.css                   # Tailwind v4 theme variables & animations from chatdeck template
│   ├── layout.tsx                    # Wraps app in AuthProvider, Navbar, Footer
│   ├── page.tsx                      # Landing page (Hero, FeaturesSection, FaqSection)
│   ├── login/page.tsx                # Login form + email verification callback handler
│   ├── signup/page.tsx               # Signup form (min 6 char password + confirm)
│   └── workspace/page.tsx            # Main authenticated repository intelligence workbench
├── components/
│   ├── navbar.tsx                    # Floating pill navbar, live /health & /api/status badge, auth controls
│   ├── markdown-viewer.tsx           # GFM Markdown renderer
│   ├── Blocks/
│   │   ├── Hero.tsx                  # Quick GitHub URL launcher + live backend/GitHub quota telemetry
│   │   ├── FeatureSection.tsx        # 6-card capability grid
│   │   ├── FaqSection.tsx            # Technical FAQ accordion
│   │   └── Footer.tsx
│   ├── ui/                           # Base UI / shadcn primitives (accordion, animated-theme-toggler, avatar, badge, button, card, input, separator, shimmer-button, textarea, toggle, toggle-group)
│   └── workspace/
│       ├── overview-tab.tsx          # Repo metadata, KPIs, commit breakdown, AI narrative, chapters, phases, milestones, tags
│       ├── heatmap-tab.tsx           # 52×7 interactive activity heatmap & streak stats
│       ├── contributors-tab.tsx      # Top contributors + AnalysisFilters + deep ContributorProfile & commits
│       ├── qa-tab.tsx                # RAG chat interface (500-char limit, 5-message rolling history)
│       ├── ingest-tab.tsx            # gitingest options, tree/content explorer, README.md generator
│       ├── onboard-tab.tsx           # Role-hinted AI onboarding guide generator
│       ├── preview-tab.tsx           # 9-step deterministic pipeline viewer + exact LLM prompt
│       └── copy-download-bar.tsx     # Shared copy-to-clipboard & Markdown file download helper
└── lib/
    ├── types.ts                      # Strict TypeScript mirrors of backend types
    ├── api.ts                        # Fetch wrapper + ApiError + typed functions for all endpoints
    ├── auth-context.tsx              # AuthProvider, localStorage ("oceanlab_access_token"), /api/auth/me hydration
    ├── repo-url.ts                   # parseGitHubRepoUrl(), date formatters
    └── utils.ts                      # cn() helper
```

---

## 5. How to Run Locally

Start **both** servers in separate terminals (use `npm.cmd` / `npx.cmd` in PowerShell):

```powershell
# Terminal 1: Backend (:4000)
cd E:\Oceanlab_X_Charusat_backend
npm.cmd run dev

# Terminal 2: Frontend (:3000)
cd E:\Oceanlab_X_Charusat_frontend
npm.cmd run dev
```

Open `http://localhost:3000` in a browser.

### Verification Commands
```powershell
# Backend build & Prisma check
cd E:\Oceanlab_X_Charusat_backend
npx.cmd prisma migrate status
npm.cmd run build

# Frontend typecheck, lint, and production build
cd E:\Oceanlab_X_Charusat_frontend
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run build
```

---

## 6. Current State & Notes for Next AI Session
- **Supabase Project**: `hoanzcuyefacffamrtqe` (`ap-northeast-1`), all 4 Prisma migrations applied (`_prisma_migrations`, `analyses`, `embeddings`, plus `app_users` created on backend startup).
- **Verified**: Backend `/health`, `/api/status`, auth, `/api/analyze`, `/api/analyze/preview`, `/api/history`, `/api/heatmap/:owner/:repo`, `/api/contributors/profile`, `/api/qa`, `/api/ingest/fetch`, `/api/ingest/readme`, and `/api/onboard` all tested live and returned HTTP 200; frontend `tsc --noEmit`, `eslint`, and `next build` all passed with 0 errors.
- **Preservation**: `E:\Oceanlab_X_Charusat_backend` and `E:\chatdeck-v1.0.0naked` source code remain unmodified.
- **Runtime**: Both dev servers are currently stopped (ports `3000` and `4000` are free).
