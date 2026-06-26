# Hashi — Architecture & Design

**Hashi (橋) — Bridging Talent and Opportunity Through Network Intelligence**

> Status: **Proposal — awaiting approval before implementation.**
> This document is the single source of truth for Hashi's architecture. Code is written only after this is approved.

---

## 0. Table of Contents

1. [Validated Tech Stack](#1-validated-tech-stack)
2. [Architecture Philosophy](#2-architecture-philosophy)
3. [System Architecture](#3-system-architecture)
4. [Provider Abstractions (Ports & Adapters)](#4-provider-abstractions-ports--adapters)
5. [Folder Structure](#5-folder-structure)
6. [Database Schema](#6-database-schema)
7. [The Intelligence Core (Non-AI)](#7-the-intelligence-core-non-ai)
8. [AI Layer & Resiliency](#8-ai-layer--resiliency)
9. [API Contracts](#9-api-contracts)
10. [Sequence Diagrams](#10-sequence-diagrams)
11. [Frontend Architecture](#11-frontend-architecture)
12. [Deployment Plan (₹0)](#12-deployment-plan-0)
13. [Testing Strategy](#13-testing-strategy)
14. [Demo Script](#14-demo-script)
15. [Open Decisions](#15-open-decisions-need-your-input)

---

## 1. Validated Tech Stack

Versions verified against official docs (2026-06).

| Layer | Choice | Version | Why / Notes |
|---|---|---|---|
| Frontend framework | React | 19.2 | Latest stable. React Compiler v1 available (optional). |
| Build tool | Vite | 6.x | Official shadcn + Tailwind v4 path. |
| Language | TypeScript | 5.x (strict) | End-to-end type safety. |
| Styling | Tailwind CSS | **v4** | CSS-first config via `@tailwindcss/vite`. No `tailwind.config.js` needed; theme tokens in `@theme`. |
| Components | shadcn/ui | latest | Owned source (copy-in), not a dependency. Fits Tailwind v4. |
| Server state | TanStack Query | v5 | Caching, background refetch, optimistic updates. |
| Graph viz | React Flow (`@xyflow/react`) | v12 | Network Explorer. |
| Icons | lucide-react | latest | SVG only. **No emojis anywhere.** |
| Animation | Framer Motion | latest | Subtle micro-interactions. |
| Backend | NestJS | 11 | DI + modules → enforces the abstraction boundaries this spec demands. |
| ORM | Prisma | 6.x | Type-safe schema, migrations, works great with Neon serverless. |
| DB | PostgreSQL (Neon) | 16 | Recursive CTEs for graph queries; Neon free tier doesn't expire. |
| Cache/Queue broker | Redis (Upstash) | 7-compat | BullMQ broker + cache + rate limiting. |
| Queue | BullMQ | latest | Resume parsing, graph recompute, AI calls (async). |
| File storage | Cloudinary | free tier | Raw resume PDFs. |
| Auth | JWT (access+refresh) via Passport | — | Vendor-neutral; swappable for OAuth later. Abstracted behind `AuthProvider`. |
| Validation | Zod (FE) + class-validator (BE) | — | Boundary validation. |
| Testing | Vitest (FE), Jest (BE), Playwright (E2E) | — | |

### Free-tier reality check (constraints that shaped the design)

| Service | Free limit | Impact | Mitigation |
|---|---|---|---|
| Render web service | Sleeps after 15 min idle, ~1 min cold start, 750 hrs/mo | Demo could be slow on first hit | Keep-alive cron (cron-job.org/UptimeRobot) pinging `/health` every 10 min; loading state on FE; pre-warm before interview. |
| Render free Postgres | **Expires in 30 days** | Unusable for a portfolio piece | **Use Neon instead** (no expiry). |
| Render free KV | In-memory only, wiped on restart | Can't be source of truth | **Use Upstash** for Redis. |
| Upstash free | ~500K commands/mo, 256MB | BullMQ polling burns commands | Use BullMQ with larger `drainDelay`, fewer workers, `removeOnComplete`; cache aggressively; consider QueueScheduler tuning. Heatmap/graph recompute on-demand, not on a tight loop. |
| Neon free | Autosuspends compute on idle | First query latency | Acceptable; warmed by keep-alive. |
| Cloudinary free | 25 credits/mo | Plenty for resume PDFs | Store only raw file; structured data in Postgres. |
| Vercel | Generous static/SSR free | Frontend host | — |

---

## 2. Architecture Philosophy

**Hexagonal (Ports & Adapters) + Clean layering**, enforced by NestJS modules.

```mermaid
flowchart LR
  subgraph Adapters_In["Inbound Adapters"]
    REST[REST Controllers]
    WS[WebSocket Gateway]
  end
  subgraph Core["Domain Core (vendor-agnostic)"]
    UC[Use Cases / Services]
    DOM[Domain Models + Scoring Engines]
    PORTS{{Ports / Interfaces}}
  end
  subgraph Adapters_Out["Outbound Adapters"]
    AI[AIProvider impls]
    CONN[ConnectionProvider impls]
    RESUME[ResumeParser impls]
    REPO[Prisma Repositories]
    FILES[Cloudinary StorageProvider]
    QUEUE[BullMQ]
  end
  REST --> UC
  WS --> UC
  UC --> DOM
  UC --> PORTS
  PORTS -. implemented by .-> AI
  PORTS -. implemented by .-> CONN
  PORTS -. implemented by .-> RESUME
  PORTS -. implemented by .-> REPO
  PORTS -. implemented by .-> FILES
  PORTS -. implemented by .-> QUEUE
```

**Iron rule:** The domain core imports **interfaces only**. It never imports `@google/generative-ai`, `prisma`, `cloudinary`, `ioredis`, `csv-parse`, etc. Concrete adapters are bound via NestJS DI tokens in module providers. Swapping a vendor = change a binding + env var. **Zero business-logic change.** This directly satisfies your "change the connection source anytime" requirement — connection ingestion is just another `ConnectionProvider`.

**Dependency rule:** dependencies point inward. Core defines ports; adapters depend on core, never the reverse.

---

## 3. System Architecture

```mermaid
flowchart TB
  User([Recruiter / Candidate]) --> FE[Vercel: React SPA]
  FE -->|HTTPS REST + JWT| API[Render: NestJS API]
  FE -.->|WS: live feed updates| API
  API --> PG[(Neon Postgres)]
  API --> REDIS[(Upstash Redis)]
  API -->|enqueue| WORKER[BullMQ Worker process]
  WORKER --> REDIS
  WORKER --> PG
  WORKER -->|abstracted| AIP[AIProvider -> Gemini API]
  WORKER -->|abstracted| RP[ResumeParser -> Gemini/Local]
  API -->|raw PDF upload| CLD[Cloudinary]
  PINGER[cron-job.org keep-alive] -->|/health every 10m| API
```

**Process topology (free-tier-friendly):** API and Worker run in the **same Render service / same process** by default (NestJS app boots HTTP server + registers BullMQ processors). This avoids paying for a second Render instance. The code is written so the worker can be split into its own process later by flipping an env flag (`RUN_WORKERS_INLINE=true|false`) — no logic change.

---

## 4. Provider Abstractions (Ports & Adapters)

Every external dependency hides behind a port. Selection is config-driven via a factory + DI token.

### 4.1 AIProvider
```ts
export interface AIProvider {
  readonly name: string;
  complete(req: AICompletionRequest): Promise<AICompletionResult>;
  isHealthy(): Promise<boolean>;
}
```
Impls: `GeminiProvider` (today), `OpenAIProvider`, `ClaudeProvider`, `LocalLLMProvider` (Ollama/Qwen/Gemma/DeepSeek later).
Selection: `AI_PROVIDER=gemini`. A `NullAIProvider` returns deterministic fallbacks so the system never hard-depends on AI.

### 4.2 ConnectionProvider (your "source can change anytime")
```ts
export interface ConnectionProvider {
  readonly source: ConnectionSource;
  fetchConnections(ctx: ImportContext): Promise<RawConnection[]>;
}
```
Impls: `CsvConnectionProvider`, `ManualConnectionProvider`, `MockConnectionProvider`, future `LinkedInConnectionProvider`. The domain consumes a normalized `RawConnection[]`; **where it came from is irrelevant** to scoring/graph logic.

### 4.3 ResumeParser
```ts
export interface ResumeParser {
  parse(file: StoredFileRef): Promise<StructuredResume>;
}
```
Impls: `GeminiResumeParser`, `LocalResumeParser` (regex/heuristics fallback), `FutureProviderResumeParser`.

### 4.4 Other ports
`StorageProvider` (Cloudinary), `JobDescriptionParser`, `AuthProvider`, `CacheProvider`, `QueuePort`, `EmbeddingProvider` (optional, for similarity).

### Provider factory pattern
```ts
// ai.module.ts
{
  provide: AI_PROVIDER_TOKEN,
  inject: [ConfigService],
  useFactory: (cfg: ConfigService): AIProvider => {
    switch (cfg.get('AI_PROVIDER')) {
      case 'gemini': return new GeminiProvider(cfg);
      case 'openai': return new OpenAIProvider(cfg);
      case 'claude': return new ClaudeProvider(cfg);
      case 'local':  return new LocalLLMProvider(cfg);
      default:       return new NullAIProvider();
    }
  },
}
```
A `ResilientAIProvider` decorator wraps the chosen provider with timeout + retry + circuit breaker, falling back to `NullAIProvider`.

---

## 5. Folder Structure

Monorepo via **pnpm workspaces** (lightweight; no Nx/Turbo needed for free-tier simplicity, but structured so we can add Turborepo later).

```
hashi/
├─ docs/
│  ├─ ARCHITECTURE.md            # this file
│  └─ diagrams/
├─ apps/
│  ├─ web/                       # React + Vite + Tailwind v4 + shadcn
│  │  ├─ src/
│  │  │  ├─ app/                 # routing, providers (QueryClient, Theme)
│  │  │  ├─ features/            # feature-sliced
│  │  │  │  ├─ feed/             # Network Intelligence Feed
│  │  │  │  ├─ network-explorer/ # React Flow graph
│  │  │  │  ├─ referrals/        # discovery + path compare
│  │  │  │  ├─ companies/
│  │  │  │  ├─ resume/
│  │  │  │  ├─ outreach/         # referral package generator
│  │  │  │  ├─ coach/            # AI networking coach
│  │  │  │  └─ auth/
│  │  │  ├─ components/ui/       # shadcn components
│  │  │  ├─ components/shared/   # AppShell, Sidebar, RightPanel, cards
│  │  │  ├─ lib/                 # api client, query keys, utils
│  │  │  ├─ hooks/
│  │  │  └─ styles/index.css     # @import "tailwindcss"; @theme tokens
│  │  └─ vite.config.ts
│  └─ api/                       # NestJS
│     ├─ src/
│     │  ├─ main.ts
│     │  ├─ app.module.ts
│     │  ├─ modules/
│     │  │  ├─ auth/
│     │  │  ├─ profile/
│     │  │  ├─ connections/      # ConnectionProvider adapters + import
│     │  │  ├─ resume/           # ResumeParser adapters
│     │  │  ├─ companies/
│     │  │  ├─ graph/            # path discovery (recursive CTE / in-mem)
│     │  │  ├─ scoring/          # ALL deterministic engines
│     │  │  ├─ referrals/        # orchestrates scoring + paths
│     │  │  ├─ jobs/             # JD parsing + match engine
│     │  │  ├─ outreach/         # referral package + messages
│     │  │  ├─ coach/            # readiness + suggestions
│     │  │  ├─ feed/             # intelligence feed generation
│     │  │  └─ ai/               # AIProvider factory + resilient wrapper
│     │  ├─ core/                # domain models, ports (interfaces), errors
│     │  │  ├─ domain/
│     │  │  └─ ports/
│     │  ├─ infra/               # prisma, redis, cloudinary, bullmq adapters
│     │  └─ common/              # guards, interceptors, dto, config
│     └─ prisma/schema.prisma
├─ packages/
│  ├─ shared-types/              # DTOs shared FE/BE (zod schemas + TS types)
│  ├─ scoring-core/              # OPTIONAL: pure TS engines (no Nest) — testable in isolation
│  └─ config/                    # eslint, tsconfig base
├─ .env.example
├─ render.yaml                   # IaC for backend
├─ pnpm-workspace.yaml
└─ README.md
```

**Why `scoring-core` as a pure package:** the deterministic engines (the "wow" of this project) become framework-free, 100% unit-testable, and reusable — strong talking point in interviews.

---

## 6. Database Schema

Prisma schema (illustrative; final field list refined in implementation). ERD:

```mermaid
erDiagram
  USER ||--|| PROFILE : has
  USER ||--o{ RESUME : uploads
  RESUME ||--o| STRUCTURED_RESUME : extracts
  USER ||--o{ CONNECTION : owns
  CONNECTION }o--|| PERSON : refers_to
  PERSON }o--o| COMPANY : works_at
  PERSON ||--o{ PERSON_SKILL : has
  PERSON ||--o{ EDUCATION : has
  PERSON ||--o{ EXPERIENCE : has
  COMPANY ||--o{ PERSON : employs
  USER ||--o{ REFERRAL_TARGET : tracks
  REFERRAL_TARGET }o--|| COMPANY : at
  REFERRAL_TARGET ||--o{ REFERRAL_PATH : has
  REFERRAL_PATH ||--o{ PATH_EDGE : contains
  USER ||--o{ JOB : saves
  JOB }o--|| COMPANY : at
  USER ||--o{ FEED_ITEM : receives
  USER ||--o{ OUTREACH_PACKAGE : generates
  SCORE_SNAPSHOT }o--|| REFERRAL_TARGET : for
```

**Core tables**

- `User`, `Profile` — account + candidate self-profile.
- `Resume` (raw file ref → Cloudinary) and `StructuredResume` (extracted JSON: education, skills, experience, projects, certs, achievements). **Raw and structured are separate**, per spec.
- `Person` — a node in the graph (a connection's identity). Has `Company`, `Education`, `Experience`, `PersonSkill`.
- `Connection` — edge from `User` → `Person`, with `relationshipStrength`, `source` (CSV/manual/mock/linkedin), `lastInteractionAt`, `activityScore`. The `source` column is exactly what lets you swap ingestion without schema change.
- `Company` — normalized companies (Microsoft, Google…).
- `ReferralTarget` — a user's "I want a referral at Company X for Role Y".
- `ReferralPath` + `PathEdge` — materialized discovered paths (You → Rahul → Amit) with computed score.
- `Job` — parsed JD with structured required/preferred skills.
- `ScoreSnapshot` — explainable score records (value + reasons[]), enabling the feed's "score improved 71→88".
- `FeedItem` — generated intelligence cards (type, payload, actions, createdAt).
- `OutreachPackage` — generated referral package + message variants.

**Graph storage decision:** Postgres (not a graph DB) — connections are bounded (1st/2nd/3rd degree). Path-finding uses **recursive CTEs** for ≤3 hops, or in-memory BFS over the user's loaded subgraph (cached in Redis). Free, no extra infra.
- *Alternative considered:* Neo4j Aura free — richer but another moving part + sleeps; rejected for simplicity. Abstraction (`GraphRepository` port) means we could swap to it later.

---

## 7. The Intelligence Core (Non-AI)

**Everything that ranks, scores, or finds is deterministic.** AI only narrates. Engines live in `scoring-core`:

| Engine | Output | Inputs (signals) |
|---|---|---|
| **Path Discovery** | ranked paths You→…→Target | BFS/CTE over connection graph, weighted by edge strength |
| **Referral Strength** | 0–100 + reasons | college/company/skill overlap, mutuals, role match, relationship strength, activity |
| **Career Similarity** | 0–100 + reasons | same college/degree/company (current+prev), shared skills/tech, role/industry/seniority |
| **Referral Success Prediction** | response probability % | relationship strength, mutuals, profile similarity, target activity, candidate quality |
| **Job Match** | 0–100 + strengths/gaps | skill overlap, experience, project relevance, education, seniority fit, stack overlap |
| **Referral Readiness** | 0–100 + strengths/gaps/recs | resume completeness, skill coverage vs target role, project signal, keyword gaps |
| **Role-Aware Ranking** | reorders candidates | boosts same-role/seniority; de-prioritizes non-relevant roles unless path is much stronger |
| **Reachability / Network Score** | metrics | degree distribution, reachable companies, second-degree growth |
| **Opportunity Heatmap** | company×strength grid | aggregated reachability + role fit |

**Explainability is structural:** every engine returns `{ score, reasons: Reason[], breakdown: Factor[] }`. The UI renders reasons; AI optionally rewrites them into prose. Weights live in a versioned config (`scoring.config.ts`) so they're tunable and auditable.

**Scoring formula pattern (normalized weighted sum):**
```
score = clamp( Σ (weightᵢ · normalize(signalᵢ)) , 0, 100 )
reasons = signals where contribution ≥ threshold
```

---

## 8. AI Layer & Resiliency

```mermaid
flowchart LR
  UC[Use Case] --> RES[ResilientAIProvider]
  RES -->|timeout+retry+breaker| SEL{AI_PROVIDER}
  SEL --> G[GeminiProvider]
  SEL --> O[OpenAIProvider]
  SEL --> C[ClaudeProvider]
  SEL --> L[LocalLLMProvider]
  RES -->|on failure / breaker open| NUL[NullAIProvider deterministic fallback]
```

- **Core never awaits AI on the critical path.** Paths, scores, matches render instantly from deterministic engines.
- AI **enhances**: prose explanations, outreach messages, summaries, strategy, coaching.
- If AI is down: `NullAIProvider` returns templated-from-data fallbacks (still personalized using structured signals, never generic "Hi hope you're well"). Feed/scoring fully functional.
- AI calls run **async via BullMQ** with results cached in Redis + persisted; UI shows skeleton → streams/polls result. Protects against Render/Upstash limits and Gemini latency.
- Prompt construction uses structured data (resume JSON, shared signals, JD) → high personalization, low hallucination.

---

## 9. API Contracts

REST, JWT-bearer, JSON, versioned under `/api/v1`. Representative endpoints (full OpenAPI generated by Nest Swagger at `/api/docs`):

```
Auth
POST   /auth/register
POST   /auth/login            -> { accessToken, refreshToken }
POST   /auth/refresh
GET    /auth/me

Profile & Resume
GET    /profile
PATCH  /profile
POST   /resume                 (multipart) -> { resumeId, status: 'processing' }
GET    /resume/:id             -> raw ref + structured (when ready)

Connections (source-agnostic)
POST   /connections/import     { source: 'csv'|'manual'|'mock', payload } -> { jobId }
GET    /connections            ?cursor= -> paginated
POST   /connections            (manual single add)
GET    /connections/import/:jobId/status

Companies
GET    /companies?search=Microsoft
GET    /companies/:id/reach    -> reachability analysis

Referrals
POST   /referrals/targets      { companyId, role } -> target
GET    /referrals/targets/:id/paths      -> ranked ReferralPath[] (deterministic)
GET    /referrals/targets/:id/score      -> ScoreSnapshot (+reasons)
POST   /referrals/paths/compare { pathIdA, pathIdB }
GET    /referrals/discovery    -> recommendation cards (ranked)

Jobs / Match
POST   /jobs                   { description } -> parsed job
GET    /jobs/:id/match         -> JobMatch { score, strengths, gaps }

Scoring (read-only, explainable)
GET    /scoring/readiness?targetId=  -> readiness {score, strengths, gaps, recs}
GET    /scoring/success?personId=&targetId= -> { probability, reasons }

Outreach / Package
POST   /outreach/package       { targetId, personId } -> async jobId
GET    /outreach/package/:id   -> full referral package
POST   /outreach/message       { targetId, personId, tone } -> async jobId

Coach
GET    /coach/suggestions      -> actionable items

Feed
GET    /feed                   ?cursor= -> FeedItem[] (cards)
WS     /feed/stream            -> live new cards

Graph
GET    /graph/network          ?depth=2 -> nodes+edges for React Flow

System
GET    /health                 -> { status, db, redis }   (keep-alive target)
```

All list endpoints: cursor pagination. All scores include `reasons`. DTOs shared via `packages/shared-types` (Zod → inferred TS).

---

## 10. Sequence Diagrams

### 10.1 Resume upload → structured extraction (async, AI-optional)
```mermaid
sequenceDiagram
  participant FE
  participant API
  participant CLD as Cloudinary
  participant Q as BullMQ/Redis
  participant W as Worker
  participant RP as ResumeParser
  participant DB as Postgres
  FE->>API: POST /resume (PDF)
  API->>CLD: upload raw file
  CLD-->>API: fileRef
  API->>DB: Resume(status=processing)
  API->>Q: enqueue parse(resumeId)
  API-->>FE: 202 { resumeId, processing }
  W->>Q: dequeue
  W->>RP: parse(fileRef)
  RP-->>W: StructuredResume (or LocalParser fallback)
  W->>DB: StructuredResume + status=ready
  FE->>API: GET /resume/:id (poll / WS)
  API-->>FE: structured data
```

### 10.2 Referral path discovery (fully deterministic)
```mermaid
sequenceDiagram
  participant FE
  participant API
  participant GR as GraphRepository
  participant SC as Scoring Engines
  participant Cache as Redis
  FE->>API: GET /referrals/targets/:id/paths
  API->>Cache: get cached subgraph
  alt cache miss
    API->>GR: recursive CTE (≤3 hops)
    GR-->>API: subgraph
    API->>Cache: set subgraph (TTL)
  end
  API->>SC: rank paths + referralStrength + reasons
  SC-->>API: ranked paths (score+reasons)
  API-->>FE: paths (instant, no AI)
```

### 10.3 Referral package generation (deterministic core + AI narration)
```mermaid
sequenceDiagram
  participant FE
  participant API
  participant SC as Scoring
  participant Q as BullMQ
  participant W as Worker
  participant AI as ResilientAIProvider
  FE->>API: POST /outreach/package {targetId, personId}
  API->>SC: compute match, fit, shared signals (deterministic)
  API->>Q: enqueue narrate(package draft)
  API-->>FE: 202 { jobId }  (draft already usable)
  W->>AI: complete(prompt w/ structured signals)
  alt AI ok
    AI-->>W: personalized prose
  else AI down
    AI-->>W: NullProvider fallback (data-driven, still specific)
  end
  W->>API: persist final package
  FE->>API: GET /outreach/package/:id
  API-->>FE: full package (intro, summary, skills, projects, match, links)
```

---

## 11. Frontend Architecture

**Shell:** 3-pane `AppShell` (Discord/Reddit/LinkedIn-inspired), responsive + collapsible.

```mermaid
flowchart LR
  subgraph AppShell
    L[Left Sidebar\nHome/Network/Companies/\nReferral Opportunities/Messages/\nAnalytics/Settings]
    M[Center: Network Intelligence Feed\n(cards, not tables)]
    R[Right: Network Score, Referral Score,\nReachability, Trending Companies,\nAI Recommendations (sticky)]
  end
```

- **Homepage = Network Intelligence Feed** (not a dashboard). Card types: Network Reach Increased, New Alumni Opportunity, Referral Path Improvement, Opportunity Alert, Top Referral Target.
- **Network Explorer:** React Flow — zoom/pan, expand/collapse, connection highlighting, company & skill clustering, path highlight.
- **Theme:** light/dark first-class, system detection, persisted (localStorage), smooth transition. Tailwind v4 `@theme` tokens + `.dark` variant.
- **Icons:** lucide-react only. **No emojis.**
- **Micro-interactions:** skeleton loaders, Framer Motion transitions, hover states, graph animations.
- **Data:** TanStack Query (query keys per resource, optimistic updates, background refetch); WebSocket for live feed.
- **State:** server state in Query; minimal UI state in React/Zustand if needed.

---

## 12. Deployment Plan (₹0)

```mermaid
flowchart LR
  GH[GitHub repo] -->|push main| V[Vercel: apps/web]
  GH -->|push main| R[Render: apps/api via render.yaml]
  R --> NEON[(Neon Postgres)]
  R --> UPSTASH[(Upstash Redis)]
  R --> CLD[Cloudinary]
  CRON[cron-job.org] -->|GET /health /10min| R
```

- **Frontend → Vercel:** SPA build, env `VITE_API_URL`.
- **Backend → Render** (Web Service, free) via `render.yaml`: build `pnpm i && pnpm --filter api build`, start `node dist/main`. Workers inline (`RUN_WORKERS_INLINE=true`) to avoid a 2nd instance.
- **DB → Neon** (free, non-expiring). Prisma migrations run on deploy.
- **Redis → Upstash** (free) for cache + BullMQ + rate limit.
- **Storage → Cloudinary** (free) for raw resumes.
- **Keep-alive:** cron-job.org hits `/health` every 10 min to fight the 15-min spin-down. Pre-warm before a demo.
- **Secrets:** Render/Vercel env vars; `.env.example` documents all keys. No secrets in repo.
- **CI:** GitHub Actions — lint, typecheck, unit tests on PR.

---

## 13. Testing Strategy

| Level | Tooling | Scope |
|---|---|---|
| Unit | Vitest / Jest | **scoring-core engines** (deterministic → exhaustive cases: weights, edge cases, explainability reasons), providers, mappers. |
| Contract | Zod schemas in `shared-types` | FE/BE DTO parity; provider port conformance tests (every `AIProvider`/`ConnectionProvider` impl passes the same suite). |
| Integration | Jest + Testcontainers (local) / Nest testing module | repositories, queue handlers, path-finding CTE vs in-mem parity. |
| API | Supertest | endpoint auth, validation, pagination. |
| E2E | Playwright | the demo flow (login → resume → import → search → paths → package → graph). |
| Frontend | Vitest + Testing Library | feed cards, theme toggle, sidebar, graph interactions (mocked). |

- **Provider abstraction is verified by tests**, not just convention: a shared "port conformance" test suite each adapter must pass — proving swap-ability.
- **Deterministic engines** are the test centerpiece (highest ROI, demo-able correctness).
- Coverage target: 90%+ on `scoring-core`.

---

## 14. Demo Script (2–3 min, interviewer-run)

1. Sign in (seeded demo account, pre-warmed).
2. Upload resume → structured profile appears.
3. Import connections (`Mock Data Generator` → instant rich graph).
4. Search **Microsoft**, select **Backend Engineer**.
5. View best referral paths (You → Rahul → Amit) with **reasons**.
6. View Referral Score, Job Match, Readiness — all explainable.
7. Generate Referral Package + personalized outreach (AI, with graceful fallback).
8. Explore the interactive Network Graph.

A **seed script** + `MockConnectionProvider` guarantees the demo always has compelling data with zero setup.

---

## 15. Open Decisions (need your input)

1. **Package manager:** I propose **pnpm workspaces** (fast, free-tier friendly). OK, or prefer npm/yarn?
2. **Auth:** custom JWT (full control, zero vendor) vs. a free auth vendor behind `AuthProvider`. I lean **custom JWT**. Agree?
3. **Worker process:** inline with API (cheaper, one Render instance) vs. separate. I propose **inline now, splittable later**. OK?
4. **Embeddings for similarity:** optional `EmbeddingProvider` (could use a free/local model) vs. pure heuristic similarity. I propose **heuristic first** (no dependency), embeddings as a future port. OK?
5. **Connection data shape:** since the source is undecided/swappable, I'll define a canonical `RawConnection` contract (name, company, title, school, skills[], relationshipHints) that every provider maps to. Any fields you know you'll want included?
6. **Graph DB:** stay on **Postgres recursive CTE** (free, simple) vs. Neo4j Aura free. I propose Postgres. Agree?

---

## Next step

On approval (and answers to §15), I'll scaffold in this order:
1. Monorepo + tooling (`pnpm`, tsconfig, eslint, `.env.example`, `render.yaml`).
2. `packages/shared-types` + `scoring-core` (with tests — the deterministic heart).
3. NestJS API skeleton with all ports + Prisma schema + migrations.
4. Provider adapters (Gemini, Csv/Manual/Mock connections, Resume parsers, Cloudinary).
5. Frontend shell (AppShell, theme, feed) → Network Explorer → feature pages.
6. Seed + demo data, CI, deploy configs.
