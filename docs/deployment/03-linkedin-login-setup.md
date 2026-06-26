# Hashi — "Sign in with LinkedIn" Setup Guide

This guide explains, step by step, how to get the LinkedIn **Client ID** and **Client
Secret** that enable the real **Sign in with LinkedIn** button in Hashi — and where to
put them.

> **Honest scope note.** LinkedIn's official API gives you the signed-in member's
> **name, email, and profile photo** only. It does **not** expose a member's
> **connections** (there is no such API for third-party apps). So "Sign in with
> LinkedIn" in Hashi verifies identity and fills in the profile — to import an actual
> network, users upload their `Connections.csv` (LinkedIn → Settings → Data Privacy →
> Get a copy of your data → Connections), which Hashi also supports.

---

## Is it already built?

Yes. The integration is already in the code:

- Backend service: [apps/api/src/modules/identity/linkedin-oauth.service.ts](../../apps/api/src/modules/identity/linkedin-oauth.service.ts)
- Endpoints:
  - `GET /api/v1/identity/linkedin/status` — tells the frontend whether it's configured (`{ "oauthEnabled": true|false }`)
  - `POST /api/v1/identity/linkedin/signin` — starts the login (returns the consent URL when configured)
  - `GET /api/v1/identity/linkedin/callback` — LinkedIn redirects here after login
- Frontend: the login page button switches **automatically** from **"Explore the demo"**
  to **"Continue with LinkedIn"** once the backend is configured (and falls back otherwise).

You only need to supply three environment variables. **No code changes required.**

| Variable | What it is |
|----------|------------|
| `LINKEDIN_CLIENT_ID` | Public identifier of your LinkedIn app |
| `LINKEDIN_CLIENT_SECRET` | Secret password of your LinkedIn app (keep private) |
| `LINKEDIN_REDIRECT_URI` | The exact callback URL LinkedIn sends users back to |

If these are unset, Hashi runs perfectly fine — the button is simply hidden and the
simulated/CSV options remain.

---

## What you need before starting

- A personal **LinkedIn account** (free).
- A **LinkedIn Page** for the app's "company". If you don't have one, you can create a
  free Page in a couple of minutes (instructions in Step 2 below). LinkedIn requires a
  Page to own a developer app.
- The base URL where your backend runs. Examples:
  - Local development: `http://localhost:3001`
  - Render: `https://hashi-api.onrender.com`
  - Oracle/own server with a domain: `https://yourdomain.com`

---

## Step 1 — Open the LinkedIn Developer Portal

1. Go to <https://www.linkedin.com/developers/apps>.
2. Sign in with your normal LinkedIn account if prompted.
3. Click **Create app** (top right).

---

## Step 2 — Create the app

You'll see a form. Fill it in:

1. **App name:** `Hashi` (or anything).
2. **LinkedIn Page:** start typing your company/page name and select it.
   - **No Page?** Click the **Create a LinkedIn Page** link, choose **Company**, give it
     a name (e.g. "Hashi"), and finish. Then come back and select it here.
3. **App logo:** upload any small image (required, can be a placeholder).
4. Tick the **legal agreement** checkbox.
5. Click **Create app**.

---

## Step 3 — Add the "Sign In with LinkedIn using OpenID Connect" product

The default app can't do logins until you add this product.

1. In your new app, open the **Products** tab.
2. Find **"Sign In with LinkedIn using OpenID Connect"**.
3. Click **Request access** / **Add**. For this product, access is **granted instantly**
   (no review needed).
4. Wait until it shows as added/active under your products. This is what unlocks the
   `openid`, `profile`, and `email` scopes Hashi uses.

---

## Step 4 — Get the Client ID and Client Secret

1. Open the **Auth** tab of your app.
2. Under **Application credentials** you'll see:
   - **Client ID** — copy it.
   - **Client Secret** — click **Generate** / the copy icon to reveal and copy it.
3. Paste both into a temporary notes file. **Treat the Client Secret like a password** —
   never commit it to GitHub or share it publicly.

---

## Step 5 — Add the Authorized Redirect URL

This is the most important and most error-prone step. The redirect URL must match
**exactly** what Hashi uses, or LinkedIn rejects the login.

1. Still on the **Auth** tab, find **OAuth 2.0 settings** →
   **Authorized redirect URLs for your app**.
2. Click **Add redirect URL** and enter your backend's callback URL — it's your backend
   base URL **plus** `/api/v1/identity/linkedin/callback`:

   | Where your backend runs | Redirect URL to add |
   |-------------------------|---------------------|
   | Local development | `http://localhost:3001/api/v1/identity/linkedin/callback` |
   | Render | `https://hashi-api.onrender.com/api/v1/identity/linkedin/callback` |
   | Your domain (Oracle, etc.) | `https://yourdomain.com/api/v1/identity/linkedin/callback` |

3. Click **Update** / **Save**.

> You can add **multiple** redirect URLs (e.g. one for local dev and one for
> production). Add whichever you'll use. Each must match character-for-character —
> `http` vs `https`, the port, and the path all matter. No trailing slash.

---

## Step 6 — Put the credentials into Hashi

Set the three environment variables wherever your backend runs.

### Local development

Create or edit `apps/api/.env` (this file is gitignored — safe for secrets):

```
LINKEDIN_CLIENT_ID=your_client_id_here
LINKEDIN_CLIENT_SECRET=your_client_secret_here
LINKEDIN_REDIRECT_URI=http://localhost:3001/api/v1/identity/linkedin/callback
```

Then restart the API:

```powershell
# PowerShell
$env:API_PORT="3001"; npm run start:api
```

> The `.env` file is loaded automatically. Alternatively you can set them inline:
> `$env:LINKEDIN_CLIENT_ID="..."; $env:LINKEDIN_CLIENT_SECRET="..."; npm run start:api`

### Render (free deployment)

1. Render dashboard → your **`hashi-api`** service → **Environment**.
2. **Add Environment Variable** for each:
   | Key | Value |
   |-----|-------|
   | `LINKEDIN_CLIENT_ID` | *(your Client ID)* |
   | `LINKEDIN_CLIENT_SECRET` | *(your Client Secret)* |
   | `LINKEDIN_REDIRECT_URI` | `https://hashi-api.onrender.com/api/v1/identity/linkedin/callback` |
3. **Save Changes** — Render redeploys automatically.

### Oracle / your own server

Edit `~/hashi/apps/api/.env`, add the same three lines (with your domain in the redirect
URI), then:

```bash
pm2 restart hashi-api
```

---

## Step 7 — Verify it works

1. **Check the backend recognizes the config** — open in a browser:
   ```
   http://localhost:3001/api/v1/identity/linkedin/status
   ```
   (or your deployed URL). It should return:
   ```json
   { "oauthEnabled": true }
   ```
   If it says `false`, the env vars aren't loaded — re-check the names and restart.

2. **Try the button** — open Hashi's **login page**. Once the backend is configured the
   button switches from **"Explore the demo"** to **"Continue with LinkedIn"**. Click it:
   - You're redirected to LinkedIn's consent screen.
   - Approve it.
   - LinkedIn sends you back to Hashi at `${WEB_URL}/auth/callback`, your session is
     created, and your verified name/email/photo are imported into your profile.

---

## Step 8 — When you deploy: which URLs change

When the frontend and backend move off `localhost` to real hosts, **four** URL settings
must line up. Get these right and sign-in works in production exactly like local.

| Setting | Lives in | Local value | Example production value | Why it matters |
|---------|----------|-------------|--------------------------|----------------|
| `LINKEDIN_REDIRECT_URI` | backend env (`apps/api/.env` / host) | `http://localhost:3001/api/v1/identity/linkedin/callback` | `https://hashi-api.onrender.com/api/v1/identity/linkedin/callback` | Where LinkedIn returns the user. **Must also be added in the LinkedIn Auth tab** (Step 5). |
| Authorized redirect URL | LinkedIn **Auth** tab (portal) | same as above | same as above | LinkedIn rejects any redirect that isn't registered here, character-for-character. |
| `WEB_URL` | backend env | `http://127.0.0.1:5173` | `https://hashi.vercel.app` | After login the backend redirects the browser to `${WEB_URL}/auth/callback`. Also used for CORS. |
| `VITE_API_URL` | frontend build env (`apps/web/.env.local` / Vercel) | `http://127.0.0.1:3001` | `https://hashi-api.onrender.com` | Where the React app sends API calls. Baked in at build time, so rebuild after changing. |

### The rule of thumb

- **`LINKEDIN_REDIRECT_URI` always points at the BACKEND** (`.../api/v1/identity/linkedin/callback`).
- **`WEB_URL` always points at the FRONTEND** (the site users see).
- **`VITE_API_URL` (frontend) always points at the BACKEND** base URL.
- Whatever you set `LINKEDIN_REDIRECT_URI` to, **add that exact string** to the LinkedIn
  Auth tab. You can register several (one for local, one for prod) at the same time.

### Concrete example — Vercel (frontend) + Render (backend)

Backend (Render → Environment):
```
LINKEDIN_CLIENT_ID=86fz5p31i5xw1y
LINKEDIN_CLIENT_SECRET=********
LINKEDIN_REDIRECT_URI=https://hashi-api.onrender.com/api/v1/identity/linkedin/callback
WEB_URL=https://hashi.vercel.app
API_URL=https://hashi-api.onrender.com
```

Frontend (Vercel → Environment Variables, then redeploy):
```
VITE_API_URL=https://hashi-api.onrender.com
```

LinkedIn **Auth** tab → Authorized redirect URLs, add:
```
https://hashi-api.onrender.com/api/v1/identity/linkedin/callback
```

> CORS is already handled: the backend allows `WEB_URL` plus any `*.vercel.app` origin
> (see [apps/api/src/main.ts](../../apps/api/src/main.ts)). If you use a custom domain,
> set `WEB_URL` to it and you're covered.

---

## Troubleshooting

**The button still says "Explore the demo" instead of "Continue with LinkedIn".**
- `/identity/linkedin/status` is returning `oauthEnabled: false`. The env vars aren't set
  or the API wasn't restarted after setting them. Confirm `LINKEDIN_CLIENT_ID` and
  `LINKEDIN_CLIENT_SECRET` are present and restart the backend.

**LinkedIn shows "The redirect_uri does not match the registered value".**
- The URL in **Step 5** must match `LINKEDIN_REDIRECT_URI` **exactly** — same scheme
  (`http`/`https`), host, port, and path, with **no trailing slash**. Fix whichever is
  wrong (usually `http` vs `https`, or a missing/extra port).

**"Bummer, something went wrong" / invalid scope on LinkedIn.**
- You haven't added the **"Sign In with LinkedIn using OpenID Connect"** product
  (Step 3), or it isn't active yet. Add it and retry.

**Login works but no email comes back.**
- The member may not have a verified primary email, or you didn't request the `email`
  scope — Hashi requests `openid profile email` by default, so just ensure the OpenID
  Connect product is added (Step 3).

**It works locally but not in production (or vice-versa).**
- Each environment needs its **own** redirect URL registered in Step 5 **and** its own
  `LINKEDIN_REDIRECT_URI` env var pointing at that environment's backend. Also check
  `WEB_URL` (backend) and `VITE_API_URL` (frontend) point at the right hosts — see Step 8.

---

## Security reminders

- The **Client Secret** is a credential. Keep it only in environment variables / the
  host's secret settings. Never paste it into source code or commit it. Hashi's
  `.gitignore` already excludes `.env` files.
- If a secret is ever exposed, go to the **Auth** tab and **regenerate** the Client
  Secret, then update your env vars.
