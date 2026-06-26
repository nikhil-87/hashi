# Hashi

**Bridging Talent and Opportunity Through Network Intelligence**

Hashi (橋, Japanese for "bridge") discovers the strongest referral paths into target
companies using graph analysis, relationship scoring, referral-success prediction,
and AI-generated outreach — with explainable results at every step.

> Architecture and design rationale: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## Why it's interesting

- **Deterministic intelligence core.** Path discovery, referral strength, job match,
  readiness, and success prediction are pure, framework-free, fully-tested functions
  in [`packages/scoring-core`](packages/scoring-core). Every score returns
  `{ score, reasons, breakdown }` — Hashi never shows a bare number.
- **AI is optional.** The platform works fully without AI. AI only *narrates*
  (outreach prose, summaries) behind an `AIProvider` port with a circuit breaker and a
  deterministic, still-personalized fallback. Swap Gemini → OpenAI → Claude → local
  with one env var, zero business-logic changes.
- **Everything is swappable.** Connection sources (CSV / manual / mock / future
  LinkedIn), resume parsers, storage, and persistence all sit behind ports
  (hexagonal architecture). The connection *source can change anytime* without
  touching the domain.
- **Zero-infra demo.** Runs end-to-end on an in-memory store with a one-click demo
  seed — no database required to explore. Production swaps in Neon Postgres via an env flag.

## Tech stack

React 19 · Vite 6 · Tailwind v4 · TanStack Query · React Flow · NestJS 11 ·
Prisma · BullMQ · TypeScript (strict). Free-tier deploy: Vercel + Render + Neon + Upstash.

## Monorepo layout

```
apps/
  api/   NestJS backend (ports & adapters)
  web/   React frontend (responsive 3-pane, dark/light)
packages/
  shared-types/   zod schemas + types shared FE/BE
  scoring-core/   deterministic, tested intelligence engines
```

## Running locally

### Prerequisites

- **Node.js ≥ 20** (developed on Node 24) and **npm ≥ 10**
- That's it. No database, Redis, or API keys are required — Hashi runs entirely
  on an in-memory store with AI disabled by default.

### 1. Install and build shared packages

```bash
npm install
npm run build:shared   # builds @hashi/shared-types and @hashi/scoring-core
```

### 2. Start the API (Terminal 1)

The API defaults to an in-memory store with AI off. **Use port 3001** — a Docker/WSL
proxy commonly hijacks `localhost:3000`.

```powershell
# PowerShell (Windows)
$env:API_PORT="3001"; $env:AI_PROVIDER="null"; $env:RESUME_PARSER="local"; npm run start:api
```

```bash
# bash / zsh (macOS, Linux)
API_PORT=3001 AI_PROVIDER=null RESUME_PARSER=local npm run start:api
```

For hot-reload during development use `npm run dev:api` (same env vars).

The API serves:
- REST: `http://localhost:3001/api/v1`
- Swagger docs: `http://localhost:3001/api/docs`
- Health check: `http://localhost:3001/api/v1/health`

### 3. Start the web app (Terminal 2)

```bash
npm run dev:web
```

Then open **http://127.0.0.1:5173/** and click **Try the live demo**. The demo seeds
a full account (profile, resume, a realistic network with 1st/2nd/3rd/3+ degree
connections, and a Backend Engineer target at Microsoft) so you can explore everything
immediately.

> The web app reads `VITE_API_URL` from [apps/web/.env.local](apps/web/.env.local)
> (defaults to `http://127.0.0.1:3001`). Change it only if you run the API on a
> different host/port.

### Useful scripts

| Command | What it does |
|---------|--------------|
| `npm run build:shared` | Build the shared packages (run after editing them) |
| `npm run start:api` | Start the API (production build) |
| `npm run dev:api` | Start the API with watch/hot-reload |
| `npm run dev:web` | Start the Vite dev server |
| `npm run build` | Build all workspaces |
| `npm run test --workspace @hashi/scoring-core` | Run the 30 engine tests |

### Configuration

Everything works with zero config. To customize, copy [.env.example](.env.example)
to `.env`. Key switches:

| Var | Default | Purpose |
|-----|---------|---------|
| `API_PORT` | `3001` | API port |
| `PERSISTENCE` | `memory` | `memory` or `prisma` (Neon Postgres) |
| `AI_PROVIDER` | `null` | `gemini` \| `openai` \| `claude` \| `local` \| `null` (deterministic fallback) |
| `RESUME_PARSER` | `local` | `gemini` or `local` (heuristic) |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | _unset_ | Enable real "Sign in with LinkedIn" (OpenID Connect) |

### Connecting LinkedIn

LinkedIn has **no public API for a member's connections** (and Proxycurl, the common
workaround, has shut down). Hashi supports the realistic paths instead:

1. **Sign in with LinkedIn (real OAuth)** — official OpenID Connect. Imports your
   verified name, email, and photo. Enable it by creating a free app at
   [linkedin.com/developers](https://www.linkedin.com/developers/), adding the
   *"Sign In with LinkedIn using OpenID Connect"* product, and setting
   `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET`. The button appears in **Settings**
   only when these are configured.
2. **Upload your `Connections.csv`** — the only way to import your *actual* network.
   Export it from LinkedIn → Settings → Data Privacy → Get a copy of your data →
   Connections, then upload it in **Settings**. The export's preamble is handled
   automatically.
3. **Load Simulated Network** — a one-click realistic demo network (with connection
   degrees) so you can try Hashi without any setup.

### Troubleshooting

- **API returns `{"detail":"Not Found"}` or won't connect on `localhost:3000`** — a
  Docker/WSL proxy is bound to 3000. Use `API_PORT=3001` (the default here).
- **Browser can't reach the dev server** — Vite is bound to `127.0.0.1:5173`; use that
  exact host, not `localhost` in some IPv6-only setups.
- **CORS errors** — make sure the web app's `VITE_API_URL` matches the API's
  host/port; both `localhost` and `127.0.0.1` on port 5173 are allowed by default.

## Tests

```bash
npm run test --workspace @hashi/scoring-core   # 30 deterministic-engine tests
npx jest --config apps/api/jest.config.cjs     # API tests (CSV/LinkedIn import, etc.)
```


## Deploy (₹0)

> **Detailed, beginner-friendly deployment guides live in
> [docs/deployment/](docs/deployment/)** — they assume no prior experience with Git,
> Vercel, or cloud platforms and describe every click:
> - [Free deployment (no credit card)](docs/deployment/01-free-deployment.md) — Vercel + Render + Neon
> - [Oracle Cloud (always-on, lifetime free, card required for signup)](docs/deployment/02-oracle-cloud-deployment.md)
> - ["Sign in with LinkedIn" setup (getting the client id/secret)](docs/deployment/03-linkedin-login-setup.md)

Quick reference:

- **Frontend → Vercel** (see [vercel.json](vercel.json))
- **Backend → Render** (see [render.yaml](render.yaml))
- **DB → Neon**, **Redis → Upstash**, **Storage → Cloudinary** — all optional, all free tier.
- A keep-alive cron (e.g. cron-job.org) pinging `/api/v1/health` mitigates Render's
  free-tier idle spin-down.

## The 2-minute demo

Sign in → upload resume → import connections → search Microsoft → select Backend
Engineer → view best referral paths (`You → Rahul → Amit`) with scores and reasons →
view readiness & job match → generate a personalized referral package → explore the
interactive network graph.
