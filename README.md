<div align="center">

# RepoLens — See Behind the Code

**Engineering intelligence, commit evolution analysis, vector RAG Q&A, and developer onboarding for GitHub repositories.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://github.com/pgvector/pgvector)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)

</div>

---

## Overview

Understanding an unfamiliar codebase or evaluating how an engineering team ships software requires more than reading `README.md` or scanning a file tree. **RepoLens** separates **deterministic repository mining** from **LLM synthesis**:

1. **Deterministic Signal Extraction**: Fetches repository metadata, tags, contributors, commit history (up to 1,000 commits), and significant commit diffs; classifies commit intent (`feat`, `fix`, `refactor`, `infra`, `test`, `docs`, `deps`); scores commit message quality (`0–100`); detects engineering phases and milestones; and computes a 52-week activity heatmap.
2. **Grounded AI Synthesis & Vector RAG**: Indexes extracted phases, contributors, milestones, and repository structure into 768-dimensional `pgvector` embeddings for multi-turn repository Q&A, narrative evolution chapters, contributor impact reviews, and role-tailored onboarding guides.
3. **Codebase Digest & Documentation**: Uses a sandboxed Python `gitingest` subprocess bridge to build bounded directory trees and source digests with include/exclude glob filtering and generate structured `README.md` documentation.

---

## System Architecture

```mermaid
flowchart LR
    Web["Next.js 16 Workbench (:3000)\nApp Router • Tailwind v4 • Base UI"]
    API["Express 5 REST API (:4000)\nJWT Auth • Rate/Error Guard"]
    Miner["GitHub REST Miner\nCommits • Diffs • Tags • Contributors"]
    Ingest["Python gitingest Bridge\nBounded Tree & Digest Subprocess"]
    DB[("PostgreSQL + pgvector\napp_users • analyses • embeddings")]
    LLM["LLM Orchestrator\nCircuit Breaker (Gemini ↔ Ollama)"]

    Web -->|"Bearer JWT + JSON"| API
    API --> Miner
    API --> Ingest
    API --> DB
    API --> LLM
    DB -->|"match_embeddings RPC / SQL"| API
```

---

## Engineering Decisions & Trade-Offs

| Area | Decision | Rationale & Trade-Off |
| --- | --- | --- |
| **Deterministic Pipeline First** | Run commit scoring, phase clustering, milestone detection, and heatmap aggregation in TypeScript before invoking an LLM. | Keeps metrics verifiable and reproducible, cuts prompt token size, and enables `/api/analyze/preview` inspection at zero LLM cost. |
| **Per-User Cache + Staleness Check** | Persist `(user_id, owner, repo)` analyses in PostgreSQL (`analyses`) and verify HEAD commit count against GitHub on subsequent hits. | Cached responses return in ~1s while surfacing exact `newCommitsSince` deltas so users explicitly trigger `/api/analyze/refresh` only when stale. |
| **Resilient Vector RAG** | Store 768-dim `VECTOR(768)` embeddings with an `ivfflat` cosine index (`match_embeddings`), queried via Supabase RPC with automatic Prisma `$queryRaw` fallback. | Prevents silent RAG outages when `SUPABASE_SERVICE_ROLE_KEY` is omitted; bounded `6s` embedding timeouts fall back to structured summary context so `/api/qa` never stalls behind reverse-proxy timeouts. |
| **Dual-Provider LLM Circuit Breaker** | Track consecutive provider failures (`LLM_MAX_FAILURES`, `LLM_COOLDOWN_MS`), support config-change half-open probes, enforce JSON output (`responseMimeType`), and degrade to structured fallback narratives. | Preserves actionable `429`/`503` errors rather than masking upstream failures behind an offline secondary provider, while keeping `/api/analyze` resilient during transient API spikes. |
| **Input & Subprocess Hardening** | Strict anchored GitHub URL parsing + `..` traversal rejection applied to all endpoints including `/api/ingest/*`, bounded `maxFileSize`, JWT error normalization (`401`), origin-validated redirects, and `trust proxy` + security headers. | Closes local-filesystem ingestion / SSRF vectors against Python `gitingest`, prevents open-redirect token leakage, and prepares the API for Nginx/ALB reverse proxies. |

---

## Core Capabilities & API Surface

All protected endpoints require `Authorization: Bearer <jwt>` obtained from `/api/auth/signup` or `/api/auth/login`.

| Workflow | Endpoint(s) | Description |
| --- | --- | --- |
| **Telemetry** | `GET /health`, `GET /api/status` | Service liveness and live GitHub REST rate-limit quota |
| **Authentication** | `POST /api/auth/signup`, `/login`, `/logout`, `GET /api/auth/me` | Bcrypt password hashing + signed JWT sessions scoped per user |
| **Repository Story & Phases** | `POST /api/analyze`, `POST /api/analyze/refresh` | Full commit mining, quality score, phases, milestones, AI narrative & RAG indexing |
| **Pipeline Inspector** | `POST /api/analyze/preview` | Executes all 9 deterministic steps and returns the exact LLM prompt without calling the model |
| **Analysis History** | `GET /api/history` | Per-user list of previously analyzed repositories sorted by recency |
| **Activity Heatmap** | `GET /api/heatmap/:owner/:repo` | 52-week × 7-day grid with streaks, active days, and peak cadence stats |
| **Contributor Deep Profiles** | `POST /api/contributors/profile` | Impact scores, specializations, and commit diffs with date, branch, path, merge, and line filters |
| **RAG Repository Q&A** | `POST /api/qa` | Multi-turn (5-message rolling history, 500-char limit) Q&A grounded in `pgvector` chunks |
| **Digest & README Studio** | `POST /api/ingest/fetch`, `POST /api/ingest/readme` | Configurable `gitingest` extraction (`includePatterns`, `excludePatterns`, `maxFileSize`) & Markdown README generation |
| **Developer Onboarding** | `POST /api/onboard` | Generates role-targeted onboarding playbooks (`roleHint`) from stored analysis, RAG chunks, and tree digest |

---

## Repository Structure

```text
RepoLens---See-Behind-the-Code/
├── .github/workflows/ci.yml   # Automated CI: backend tsc + Prisma validate; frontend tsc, eslint & Next.js build
├── docs/
│   ├── ARCHITECTURE.md        # Detailed system design, schema, RAG & security internals
│   └── DEPLOYMENT.md          # Production & AWS Free-Tier EC2 + Nginx + Supabase IPv4 deployment guide
├── backend/                   # Express 5 + TypeScript API, Prisma schema & migrations, Python gitingest runner
├── frontend/                  # Next.js 16 (App Router) + React 19 + Tailwind CSS v4 workbench
├── .gitignore
├── LICENSE
└── README.md
```

---

## Local Quick Start

### Prerequisites
- **Node.js 20+** and **npm 10+**
- **Python 3.10+** (`pip install gitingest`) and **`git`** CLI
- **PostgreSQL 14+** with `pgvector` (local Postgres or [Supabase](https://supabase.com/) free tier)
- **GitHub Personal Access Token** (`GITHUB_TOKEN`) and **Google Gemini API Key** (`GEMINI_API_KEY`) — or local **Ollama** (`LLM_PROVIDER=ollama`)

### 1. Backend Setup (`http://localhost:4000`)

```bash
cd backend
cp .env.example .env
# Populate DATABASE_URL, DIRECT_URL, GITHUB_TOKEN, GEMINI_API_KEY, AUTH_JWT_SECRET, etc.

npm install
python -m pip install -r requirements.txt
npx prisma migrate deploy
npx prisma generate
npm run dev
```

*(On Windows PowerShell with restricted script policies, use `npm.cmd` and `npx.cmd`.)*

### 2. Frontend Setup (`http://localhost:3000`)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` in your browser, create an account, and enter any public GitHub repository URL with at least 10 commits.

---

## Documentation

- **[Architecture Deep Dive](docs/ARCHITECTURE.md)** — Pipeline stages, PostgreSQL/`pgvector` data model, LLM circuit breaker, and security controls.
- **[Deployment Guide](docs/DEPLOYMENT.md)** — Production configuration, IPv4 pooler tuning, Nginx timeouts, and single-instance AWS EC2 deployment.
- **[Backend API Reference](backend/README.md)** | **[Frontend Guide](frontend/README.md)**
