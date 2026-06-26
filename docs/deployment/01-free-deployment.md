# Hashi — Free Deployment Guide (₹0, no credit card)

This guide takes you from **nothing** to a **live, public Hashi link** you can share —
using only free services that do **not** require a credit card.

We will use:

- **GitHub** — stores your code (free)
- **Render** — runs the backend API (free)
- **Vercel** — hosts the frontend website (free)
- **Neon** — Postgres database (free, *optional* — Hashi runs without it)
- **Upstash** — Redis (free, *optional*)
- **cron-job.org** — keeps the backend awake (free)

**Time needed:** about 30–45 minutes the first time.

> Every step is spelled out. If you've never used these tools, just follow along
> literally. Words in **bold** are buttons or links you click on the websites.

---

## Table of contents

1. [Step 0 — Install Git](#step-0--install-git)
2. [Step 1 — Put your code on GitHub](#step-1--put-your-code-on-github)
3. [Step 2 — (Optional) Create a free Postgres database on Neon](#step-2--optional-create-a-free-postgres-database-on-neon)
4. [Step 3 — (Optional) Create a free Redis on Upstash](#step-3--optional-create-a-free-redis-on-upstash)
5. [Step 4 — Deploy the backend (API) on Render](#step-4--deploy-the-backend-api-on-render)
6. [Step 5 — Deploy the frontend (website) on Vercel](#step-5--deploy-the-frontend-website-on-vercel)
7. [Step 6 — Connect the two (CORS + API URL)](#step-6--connect-the-two-cors--api-url)
8. [Step 7 — Keep the backend awake](#step-7--keep-the-backend-awake)
9. [Step 8 — (Optional) Real "Sign in with LinkedIn"](#step-8--optional-real-sign-in-with-linkedin)
10. [Troubleshooting](#troubleshooting)
11. [What "free" really means here](#what-free-really-means-here)

---

## Step 0 — Install Git

Git is the tool that uploads your code to GitHub.

### Windows

1. Go to <https://git-scm.com/download/win>. The download starts automatically.
2. Run the downloaded `.exe`. Click **Next** on every screen (the defaults are fine),
   then **Install**, then **Finish**.
3. To confirm it worked: press the **Windows key**, type `cmd`, open **Command Prompt**,
   and type:
   ```
   git --version
   ```
   You should see something like `git version 2.xx`. If you do, Git is installed.

### macOS

1. Open the **Terminal** app (press `Cmd+Space`, type "Terminal", press Enter).
2. Type `git --version` and press Enter.
3. If Git isn't installed, macOS will pop up a window offering to install
   "command line developer tools". Click **Install** and wait.

### Tell Git who you are (one time only)

In the same terminal/command prompt, run these two lines (use your own name/email):

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

---

## Step 1 — Put your code on GitHub

GitHub is a free website that stores code. Render and Vercel will pull your code from
here automatically.

### 1a. Create a GitHub account

1. Go to <https://github.com/signup>.
2. Enter your email, pick a password and a username, solve the puzzle, and verify your
   email. Done — you now have a GitHub account.

### 1b. Create an empty repository ("repo")

1. After logging in, click the **+** icon at the top-right of GitHub → **New repository**.
2. **Repository name:** type `hashi`.
3. Leave it set to **Public** (so recruiters can see it) or **Private** (still works
   with Render/Vercel) — your choice.
4. **Do NOT** check "Add a README" or any other box. We want it empty.
5. Click **Create repository**.
6. GitHub now shows a page with some commands. Keep this tab open — you'll need the URL
   at the top, which looks like `https://github.com/yourname/hashi.git`.

### 1c. Upload your code

Open your terminal/command prompt and navigate into your Hashi project folder. For
example, if it's on your Desktop:

```bash
cd Desktop/personal-projects/hashi
```

> Tip: type `cd ` (with a space), then drag the Hashi folder from your file explorer
> into the terminal — it pastes the path for you. Then press Enter.

Now run these commands **one at a time** (copy each line, press Enter, wait for it to
finish). Replace the URL in the 4th line with **your** repo URL from step 1b:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourname/hashi.git
git push -u origin main
```

- The first time you `push`, a browser window or popup may ask you to **log in to
  GitHub** — do it. (On Windows it's "Git Credential Manager".)
- When it finishes, refresh your GitHub repo page. You should see all your Hashi files.
  **Your code is now on GitHub.**

> **Important:** Hashi already includes a `.gitignore` that prevents secrets and
> `node_modules` from being uploaded. Never put real passwords/API keys directly in
> code — we'll add those as "environment variables" on the hosting sites instead.

Whenever you change code later, you publish updates with:

```bash
git add .
git commit -m "describe what you changed"
git push
```

Render and Vercel automatically redeploy when you push.

---

## Step 2 — (Optional) Create a free Postgres database on Neon

**You can skip this entirely** and Hashi will run on its built-in in-memory store
(`PERSISTENCE=memory`). Data resets when the backend restarts, which is fine for a
demo. Do this step only if you want data to **persist**.

1. Go to <https://neon.tech> and click **Sign up**. Sign up with your GitHub account
   (easiest) or email. No credit card is asked.
2. After signup it creates a **project** for you. If it asks, name it `hashi` and pick
   the region closest to you. Click **Create**.
3. On the project dashboard, find the **Connection string** box. It looks like:
   ```
   postgresql://alex:AbC123@ep-cool-name-12345.us-east-2.aws.neon.tech/neondb?sslmode=require
   ```
4. Click the **copy** icon next to it. **Paste it into a notes file** for a minute —
   you'll need it in Step 4. This single value is both your `DATABASE_URL` and
   `DIRECT_URL`.

> Note: Neon's free database **pauses** when idle and wakes on the next query (adds ~1
> second to the first request). That's normal and fine for a portfolio.

---

## Step 3 — (Optional) Create a free Redis on Upstash

**Also optional.** Hashi works without Redis. Only do this if you later enable
background jobs/caching.

1. Go to <https://upstash.com> → **Sign up** (GitHub or email, no card).
2. Click **Create Database**. Give it a name like `hashi`, pick a region near you,
   leave the defaults, and click **Create**.
3. On the database page, scroll to **Connect** → find the Redis URL that starts with
   `rediss://`. Copy it and save it in your notes as `REDIS_URL`.

---

## Step 4 — Deploy the backend (API) on Render

Render runs your NestJS backend. Hashi already contains a `render.yaml` file that tells
Render exactly how to build and run it, so this is mostly clicking.

### 4a. Sign up

1. Go to <https://render.com> → **Get Started** → sign up with **GitHub** (recommended,
   so Render can see your repo). No credit card required for free services.
2. When prompted, **authorize Render to access your GitHub**. You can grant access to
   just the `hashi` repo.

### 4b. Create the service from the blueprint

Because Hashi has a `render.yaml`, use Render's "Blueprint" feature:

1. In the Render dashboard click **New** (top right) → **Blueprint**.
2. Find and select your **`hashi`** repository → click **Connect**.
3. Render reads `render.yaml` and shows a service named **`hashi-api`**. Click
   **Apply** / **Create**.
4. It will start building. The first build takes **5–10 minutes** (it installs
   dependencies and compiles TypeScript). You can watch the logs scroll.

### 4c. Set environment variables

While it builds (or after), open the **`hashi-api`** service → **Environment** tab (left
sidebar). The blueprint already sets safe defaults (`PERSISTENCE=memory`,
`AI_PROVIDER=null`, etc.). Add or confirm these:

| Key | Value | Notes |
|-----|-------|-------|
| `WEB_URL` | *(leave blank for now)* | You'll fill this with your Vercel URL in Step 6 |
| `DATABASE_URL` | *(your Neon string)* | **Only if** you did Step 2 |
| `DIRECT_URL` | *(same Neon string)* | **Only if** you did Step 2 |
| `PERSISTENCE` | `prisma` | **Only if** you did Step 2. Otherwise leave as `memory` |
| `REDIS_URL` | *(your Upstash URL)* | **Only if** you did Step 3 |

To add one: click **Add Environment Variable**, type the **Key** and **Value**, then
**Save Changes**. Render redeploys automatically after saving.

> `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are auto-generated by the blueprint —
> you don't need to set them.

### 4d. Get your backend URL

When the deploy finishes (status turns green, "Live"), Render shows your service URL at
the top, like:

```
https://hashi-api.onrender.com
```

**Copy and save it.** Test it by opening this in your browser:

```
https://hashi-api.onrender.com/api/v1/health
```

You should see `{"status":"ok",...}`. (The first load may take ~50 seconds while it
wakes up — that's the free tier sleeping. It's normal.)

---

## Step 5 — Deploy the frontend (website) on Vercel

Vercel hosts the React website. Hashi already has a `vercel.json` describing how to
build it.

### 5a. Sign up

1. Go to <https://vercel.com> → **Sign Up** → choose **Continue with GitHub**. No card
   needed.
2. Authorize Vercel to access your GitHub.

### 5b. Import the project

1. On the Vercel dashboard click **Add New…** → **Project**.
2. Find your **`hashi`** repo in the list → click **Import**.
3. Vercel detects the settings from `vercel.json`. You generally **don't** need to
   change the Build/Output settings — they're already defined. If Vercel asks for a
   "Root Directory", leave it as the repository root (`./`).
4. **Before deploying**, expand **Environment Variables** and add one:
   - **Key:** `VITE_API_URL`
   - **Value:** your Render backend URL from Step 4d, e.g. `https://hashi-api.onrender.com`
   - Click **Add**.
5. Click **Deploy**. It builds for 1–3 minutes.

### 5c. Get your website URL

When it finishes, Vercel shows a **Congratulations** screen with your live link, like:

```
https://hashi-yourname.vercel.app
```

**Copy and save it.** This is the link you share. Click **Visit** to open it.

> If the page loads but clicking "Try the live demo" shows an error, that's expected
> until you finish Step 6 (the backend doesn't yet allow your website's address).

---

## Step 6 — Connect the two (CORS + API URL)

Right now the backend doesn't know to trust your new website address, so the browser
blocks requests ("CORS error"). Fix it:

1. Go back to **Render** → your **`hashi-api`** service → **Environment**.
2. Set the **`WEB_URL`** variable to your **exact** Vercel URL from Step 5c, e.g.:
   ```
   https://hashi-yourname.vercel.app
   ```
   (No trailing slash.)
3. Click **Save Changes**. Render redeploys (~1–2 minutes).

> Hashi's backend already allows any `*.vercel.app` domain by default, so this often
> works even before you set `WEB_URL`. Setting `WEB_URL` makes it explicit and is the
> correct production setting.

4. Once Render is green again, open your Vercel link and click **Try the live demo**.
   It should log you in and show the feed. **You're live!** 🎉
   (First click may be slow if the backend was asleep — wait ~50 seconds and retry.)

---

## Step 7 — Keep the backend awake

Render's free backend **sleeps after 15 minutes** of no traffic, so the first visit
after a quiet period is slow (~50s). A free pinger keeps it warm.

1. Go to <https://cron-job.org> → **Sign up** (free, no card).
2. Click **Create cronjob**.
3. **Title:** `Hashi keep-alive`.
4. **URL:** your health endpoint:
   ```
   https://hashi-api.onrender.com/api/v1/health
   ```
5. **Schedule:** choose **Every 10 minutes** (or use the custom schedule `*/10 * * * *`).
6. Click **Create**. That's it — it now pings your backend every 10 minutes so it
   rarely sleeps.

> Before showing the app to someone, open the website once yourself a minute early to
> be safe.

---

## Step 8 — (Optional) Real "Sign in with LinkedIn"

This adds a genuine **Sign in with LinkedIn** button that imports the user's verified
name, email, and photo. (LinkedIn does **not** provide connections via API — users
upload their `Connections.csv` for that, which Hashi already supports.)

**Full step-by-step instructions — including how to create the LinkedIn app and get the
Client ID / Client Secret — are in
[03-linkedin-login-setup.md](03-linkedin-login-setup.md).**

In short: create a free app at <https://www.linkedin.com/developers/>, add the
*"Sign In with LinkedIn using OpenID Connect"* product, register the redirect URL
`https://hashi-api.onrender.com/api/v1/identity/linkedin/callback`, then add these env
vars on Render and save:

| Key | Value |
|-----|-------|
| `LINKEDIN_CLIENT_ID` | *(your Client ID)* |
| `LINKEDIN_CLIENT_SECRET` | *(your Client Secret)* |
| `LINKEDIN_REDIRECT_URI` | `https://hashi-api.onrender.com/api/v1/identity/linkedin/callback` |

After redeploy, the **Sign in with LinkedIn** button appears in Hashi's **Settings**
automatically.

---

## Troubleshooting

**The website loads but "Try the live demo" / login fails.**
- Most common cause: `VITE_API_URL` (on Vercel) doesn't match your Render URL, or
  `WEB_URL` (on Render) doesn't match your Vercel URL. Re-check both for typos and make
  sure there's **no trailing slash**. After changing a Vercel env var you must
  **redeploy** (Vercel → your project → **Deployments** → **⋯** → **Redeploy**).

**First request is very slow, then it works.**
- That's the Render free tier waking from sleep (~50s). Step 7 reduces this. It's normal
  and harmless for a portfolio.

**Render build failed.**
- Open the **Logs** tab and read the last red lines. Usually it's a typo in an env var.
  Also ensure your code actually pushed to GitHub (Step 1c) — Render builds what's on
  GitHub, not what's on your computer.

**"CORS" error in the browser console.**
- The backend isn't allowing your website's address. Set `WEB_URL` on Render to your
  exact Vercel URL (Step 6) and let it redeploy.

**I changed code. How do I update the live site?**
- In your project folder run:
  ```bash
  git add .
  git commit -m "my change"
  git push
  ```
  Render and Vercel redeploy automatically within a couple of minutes.

**Neon database "expired" or won't connect.**
- Neon free projects don't expire, but they **pause** when idle and resume on the next
  query (a ~1s delay on the first request). If a connection truly fails, re-copy the
  connection string from the Neon dashboard into `DATABASE_URL`/`DIRECT_URL`.

---

## What "free" really means here

| Service | Free limit | Impact on Hashi |
|---------|-----------|-----------------|
| Render (web) | Sleeps after 15 min idle; 750 hrs/month | First request slow; keep-alive fixes it |
| Vercel | Generous static hosting | None for this app |
| Neon | 1 free project; pauses when idle | ~1s first-query delay |
| Upstash | ~500K commands/month | Only matters if you enable Redis features |
| cron-job.org | Unlimited basic crons | None |

This stack costs **₹0 forever** and needs **no credit card**. The only real trade-off is
the backend's cold-start after inactivity — perfectly acceptable for a portfolio piece.

When you're ready for an always-on, faster server, see
[02-oracle-cloud-deployment.md](02-oracle-cloud-deployment.md).
