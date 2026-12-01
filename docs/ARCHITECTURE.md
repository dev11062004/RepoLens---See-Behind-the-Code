# Architecture & Engineering Internals

This document details RepoLens's internal architecture, data model, retrieval pipeline, resilience mechanisms, and security boundaries.

---

## 1. End-to-End Request Lifecycle

### Repository Analysis (`POST /api/analyze`)
1. **Validation & Cache Check**: `parseGitHubUrl` validates and extracts `{ owner, repo }`. `getStoredAnalysis` queries `analyses` case-insensitively scoped to `req.authUserId`.
2. **Staleness Detection**: On a cache hit, `checkStaleness` issues a lightweight `per_page=1` GitHub commits check using `Link` pagination headers to compute `newCommitsSince` against `STALE_THRESHOLD_COMMITS` (default `5`).
3. **Deterministic Mining (`runFullAnalysis`)**:
   - Parallel metadata fetch: repository info, top contributors, and tags.
   - Commit metadata pagination up to `MAX_COMMITS_TO_FETCH` (`1000`); rejects repositories below `MIN_COMMITS_REQUIRED` (`10`) with `400 TOO_FEW_COMMITS`.
   - `selectSignificantCommits` scores first/last commits, tagged commits, release/architecture keywords, and time-distributed samples, then fetches detailed diff stats for up to `MAX_DETAILED_COMMITS` (`50`) plus unresolved commits.
   - `processCommits`, `normalizeContributors`, `detectPhases`, `detectMilestones`, `calculateOverallQuality`, and `getTypeBreakdown` produce a deterministic `AnalysisSummary`.
4. **Narrative Synthesis & Async Indexing**:
   - `generateNarrative` invokes the LLM orchestrator (`Gemini` primary / `Ollama` secondary) with strict JSON parsing and chapter normalization.
   - `saveAnalysis` persists `repoMeta`, `summary`, and `narrative` in `analyses` and asynchronously triggers `ragService.indexAnalysis` to embed and store RAG chunks.

---

## 2. Database & Vector Schema

Managed via Prisma (`backend/prisma/schema.prisma`) + raw SQL migrations (`backend/prisma/migrations/`):

| Table / Function | Storage Engine | Purpose |
| --- | --- | --- |
| `app_users` | PostgreSQL | User accounts (`id`, unique `email`, `password_hash`, `email_verified`) |
| `analyses` | PostgreSQL (`JSONB`) | User-scoped cached analyses (`@@unique([userId, owner, repo])`) |
| `embeddings` | PostgreSQL + `pgvector` | 768-dimensional vectors (`VECTOR(768)`), `ivfflat` cosine index (`lists = 100`), chunk type & metadata |
| `match_embeddings(...)` | PL/SQL (`SECURITY DEFINER`) | Cosine similarity ranking scoped by `(p_user_id, p_owner, p_repo)` |

### Dual-Path Vector Retrieval
`retrieveChunks` in `backend/src/services/ragService.ts` uses Supabase RPC (`match_embeddings`) when `SUPABASE_SERVICE_ROLE_KEY` is configured, and falls back seamlessly to parameterized Prisma `$queryRaw` cosine similarity queries against `embeddings` when running with `DATABASE_URL` alone.

---

## 3. Resilience & Timeout Boundaries

- **Embedding Timeout Guard**: `embedTexts` enforces a `6s` timeout per call and short-circuits immediately on non-404 errors (network, quota, or key errors) instead of iterating all 5 fallback embedding model names sequentially.
- **LLM Circuit Breaker**: Tracks consecutive provider failures against `LLM_MAX_FAILURES` and opens the circuit for `LLM_COOLDOWN_MS`, supports early half-open probing if config changes, enforces `45s` Gemini generation timeouts and `15s` Ollama `AbortController` timeouts, and preserves primary Gemini errors when local Ollama is offline.
- **Database Pool & Outage Behavior**: `DATABASE_URL` accepts `connection_limit` & `pool_timeout` to prevent connection exhaustion on pooled/free Postgres tiers; startup DB errors log without crashing `/health`, and transient Prisma connection errors map to `503 DB_UNAVAILABLE`.
- **GitHub API Guard**: Handles `429` and `403` (`retry-after` or `x-ratelimit-remaining: 0`) as `429 RATE_LIMITED`, network faults as `503 GITHUB_UNAVAILABLE`, and batches `minLinesChanged` enrichment in groups of 10.

---

## 4. Security Controls

- **SSRF / Local File Read Prevention**: `parseGitHubUrl` uses an anchored `github.com/<owner>/<repo>` pattern rejecting `..` path traversal, and `/api/ingest/fetch` and `/api/ingest/readme` normalize URLs through it before invoking Python `gitingest` (preventing local filesystem paths from being passed to `gitingest.ingest()`).
- **JWT & Open-Redirect Hardening**: Invalid/expired JWTs are explicitly mapped to `401 AUTH_INVALID`; `/api/auth/verify-email` validates redirect targets against `FRONTEND_URL` origin; frontend login/signup `?next=` redirects only accept relative paths.
- **HTTP Hardening**: `x-powered-by` disabled, `trust proxy` enabled for reverse proxies, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict multi-origin CORS allowlisting (`403 CORS_ORIGIN_BLOCKED`).
