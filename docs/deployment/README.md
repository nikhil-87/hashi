# Deploying Hashi

This folder contains **complete, beginner-friendly, step-by-step** guides to put
Hashi on the public internet. No prior experience with Git, Vercel, or cloud
platforms is assumed — every click is described.

Pick the path that fits you:

| Guide | Cost | Credit card? | Best for |
|-------|------|--------------|----------|
| [01-free-deployment.md](01-free-deployment.md) | **₹0 / $0** | **No** | Portfolios, demos, sharing a link with recruiters |
| [02-oracle-cloud-deployment.md](02-oracle-cloud-deployment.md) | ₹0 (Always Free tier) | **Yes** (for verification only) | A server that never sleeps, full control, when you have a card |
| [03-linkedin-login-setup.md](03-linkedin-login-setup.md) | ₹0 | No | Add-on: enabling the real "Sign in with LinkedIn" button (client id/secret) |

---

## Which should I choose?

- **Start with [the free deployment](01-free-deployment.md).** It needs no credit
  card and gets you a working public URL in about 30–45 minutes. The only downside is
  the backend "sleeps" after 15 minutes of inactivity and takes ~50 seconds to wake up
  on the first request (we mitigate this with a free keep-alive pinger).

- **Use [Oracle Cloud](02-oracle-cloud-deployment.md)** later if you get a credit card
  and want a server that is always on, faster, and fully under your control. Oracle's
  "Always Free" tier is genuinely free for life, but it requires a card for identity
  verification during signup.

---

## Before you start (both guides)

You will create free accounts on a few websites. Have these ready:

- An **email address** you can receive verification emails on.
- A **GitHub account** (free) — this is where your code lives. Both guides start by
  walking you through this.

You do **not** need to install anything complicated. Where a guide asks you to run a
command, it tells you exactly what to type and where.

---

## A quick mental model of what we're deploying

Hashi has two parts that run separately:

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│   Frontend      │  calls  │    Backend       │  reads  │    Database     │
│  (the website)  │ ──────► │  (the API)       │ ──────► │   (Postgres)    │
│  React + Vite   │  HTTPS  │  NestJS          │         │   Neon / Oracle │
└─────────────────┘         └──────────────────┘         └─────────────────┘
   hosted on Vercel            hosted on Render              Neon (free)
   (or Oracle)                 (or Oracle)
```

- The **frontend** is just static files (HTML/JS/CSS) — cheap and easy to host.
- The **backend** is a running Node.js server — needs a host that keeps a process alive.
- The **database** stores users, profiles, connections, and analyses.

> Good news: Hashi runs **without a database** using an in-memory store
> (`PERSISTENCE=memory`, the default). You can deploy and demo with **zero database
> setup**. The database steps are included for when you want data to persist across
> restarts — both guides clearly mark them as optional.

When you finish either guide you'll have a public link like
`https://hashi-yourname.vercel.app` that anyone can open.
