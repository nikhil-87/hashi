# Hashi — Oracle Cloud Deployment Guide (Always Free, lifetime)

This guide deploys Hashi on a **single Oracle Cloud virtual machine (VM)** that runs
**24/7, never sleeps**, and is **free for life** under Oracle's "Always Free" tier.

> **Credit card note:** Oracle requires a credit/debit card **only to verify your
> identity** during signup. The Always Free resources we use are **not charged**. As
> long as you stay on Always Free shapes (this guide does), your card is never billed.
> If you don't have a card yet, use the [free Render/Vercel guide](01-free-deployment.md)
> for now and come back to this later.

**What you get:** one Ubuntu server running the backend, the frontend, Nginx (the web
"front door"), and optionally a Postgres database — all on one machine you fully
control.

**Time needed:** about 60–90 minutes the first time (more reading than clicking).

> This guide assumes **zero prior server experience**. Every command is explained.
> When you see a box like `sudo apt update`, you type that exact text into the server
> and press Enter.

---

## Table of contents

1. [Concepts in 60 seconds](#concepts-in-60-seconds)
2. [Step 1 — Create an Oracle Cloud account](#step-1--create-an-oracle-cloud-account)
3. [Step 2 — Create your server (VM instance)](#step-2--create-your-server-vm-instance)
4. [Step 3 — Open the network ports](#step-3--open-the-network-ports)
5. [Step 4 — Connect to your server (SSH)](#step-4--connect-to-your-server-ssh)
6. [Step 5 — Install the tools](#step-5--install-the-tools)
7. [Step 6 — Get Hashi's code onto the server](#step-6--get-hashis-code-onto-the-server)
8. [Step 7 — Build Hashi](#step-7--build-hashi)
9. [Step 8 — (Optional) Set up the Postgres database](#step-8--optional-set-up-the-postgres-database)
10. [Step 9 — Run the backend forever with PM2](#step-9--run-the-backend-forever-with-pm2)
11. [Step 10 — Serve everything with Nginx](#step-10--serve-everything-with-nginx)
12. [Step 11 — Open the firewall inside the server](#step-11--open-the-firewall-inside-the-server)
13. [Step 12 — (Optional) A free domain + HTTPS](#step-12--optional-a-free-domain--https)
14. [Step 13 — Updating Hashi later](#step-13--updating-hashi-later)
15. [Troubleshooting](#troubleshooting)

---

## Concepts in 60 seconds

- A **VM (virtual machine) / instance** is a computer in Oracle's data center that you
  rent (here, for free). You control it remotely.
- **SSH** is how you log into that computer from your own machine — a secure terminal.
- **Nginx** is a program that listens on the public web port (80/443) and forwards
  requests: website files to visitors, and `/api/...` requests to the backend.
- A **reverse proxy** just means "Nginx sits in front and routes traffic". This lets
  the frontend and backend share one address.
- **PM2** keeps the Node.js backend running and restarts it if it crashes or the server
  reboots.

Final picture:

```
                    Your Oracle VM (one Ubuntu server, public IP)
   Visitor ──HTTPS──►  Nginx (port 443/80)
                         ├── "/"        → serves the built React files (frontend)
                         └── "/api/..." → forwards to Node backend on port 3001
                                                   │
                                                   └── (optional) Postgres on same server
```

---

## Step 1 — Create an Oracle Cloud account

1. Go to <https://www.oracle.com/cloud/free/> and click **Start for free**.
2. Fill in your country, name, and email; verify the email.
3. Enter your address and a **mobile number** (verified by SMS).
4. Add your **credit/debit card** for identity verification. Oracle places a small
   temporary hold (often ₹0–₹75) that is **refunded**. You are **not** signing up for
   paid usage.
5. Choose a **Home Region** close to you (e.g. *India South (Hyderabad)* or
   *India West (Mumbai)*). ⚠️ **You cannot change this later**, and your free resources
   live in this region — pick the nearest one.
6. Finish signup and wait for the "Account is ready" email (usually minutes).
7. Sign in at <https://cloud.oracle.com>.

---

## Step 2 — Create your server (VM instance)

We'll create an **Ampere A1 (ARM)** machine — Oracle's Always Free tier gives you up to
**4 CPU cores and 24 GB RAM** of these for free, which is plenty.

1. In the Oracle Cloud console, click the **☰ menu** (top-left) → **Compute** →
   **Instances**.
2. Click **Create instance**.
3. **Name:** `hashi-server` (anything is fine).
4. **Image and shape** — click **Edit**:
   - **Image:** click **Change image**, choose **Canonical Ubuntu** (e.g. *Ubuntu
     22.04*), click **Select image**.
   - **Shape:** click **Change shape** → select **Ampere** → choose
     **VM.Standard.A1.Flex** → set **OCPUs = 2** and **Memory = 12 GB** (well within the
     free 4 OCPU / 24 GB limit) → **Select shape**.
   > If Ampere shows "out of capacity" in your region, either try **1 OCPU / 6 GB**, try
   > again later, or pick the AMD **VM.Standard.E2.1.Micro** (1 core, 1 GB) which is also
   > Always Free but slower.
5. **Networking:** leave the defaults. It will **Create a new virtual cloud network**
   and assign a **public IPv4 address** — make sure **"Assign a public IPv4 address"**
   is **Yes**.
6. **Add SSH keys** — this is how you'll log in. Choose **Generate a key pair for me**:
   - Click **Save private key** → it downloads a file like `ssh-key-2026-….key`.
     **Keep this file safe** — it's the only key to your server. Move it somewhere you'll
     remember, e.g. a `keys` folder in your home directory.
   - (Optionally also **Save public key**.)
7. Click **Create**. After a minute the instance status turns **Running**.
8. On the instance page, copy the **Public IP address** (e.g. `140.238.x.x`). Save it —
   you'll use it everywhere below.

---

## Step 3 — Open the network ports

By default Oracle blocks incoming web traffic. We must allow ports **80** (HTTP) and
**443** (HTTPS) in the cloud firewall ("Security List").

1. On your instance page, under **Instance details**, click the **Virtual cloud
   network** link (e.g. `vcn-2026...`).
2. In the left list click **Security Lists** → click the **Default Security List**.
3. Click **Add Ingress Rules** and add these (one rule each):

   | Source CIDR | IP Protocol | Destination Port Range | Purpose |
   |-------------|-------------|------------------------|---------|
   | `0.0.0.0/0` | TCP | `80` | Web (HTTP) |
   | `0.0.0.0/0` | TCP | `443` | Web (HTTPS) |

   For each: set **Source CIDR** to `0.0.0.0/0`, **IP Protocol** to **TCP**, and
   **Destination Port Range** to the port number. Leave the rest blank. Click
   **Add Ingress Rules**.

> Port **22** (SSH) is already open by default — that's how you log in.
> We do **not** open 3001 publicly; Nginx will reach the backend internally.

---

## Step 4 — Connect to your server (SSH)

You'll log into the server using the key file you downloaded in Step 2.

### Windows (PowerShell)

1. Open **PowerShell** (Windows key → type "PowerShell" → Enter).
2. Go to where your key file is. If it's in `Downloads`:
   ```powershell
   cd ~/Downloads
   ```
3. Lock down the key file's permissions (Windows requires this or SSH refuses the key):
   ```powershell
   icacls "ssh-key-2026-06-26.key" /inheritance:r
   icacls "ssh-key-2026-06-26.key" /grant:r "$($env:USERNAME):(R)"
   ```
   (Replace the filename with your actual key file name.)
4. Connect (replace the filename and the IP with yours):
   ```powershell
   ssh -i "ssh-key-2026-06-26.key" ubuntu@140.238.x.x
   ```
5. The first time it asks *"Are you sure you want to continue connecting?"* — type
   `yes` and press Enter.

### macOS / Linux

1. Open **Terminal**.
2. Lock the key permissions and connect (replace filename + IP):
   ```bash
   chmod 600 ~/Downloads/ssh-key-2026-06-26.key
   ssh -i ~/Downloads/ssh-key-2026-06-26.key ubuntu@140.238.x.x
   ```
3. Type `yes` if prompted.

You're now "inside" the server — the prompt changes to something like
`ubuntu@hashi-server:~$`. **Every command from here on is typed into this SSH session**,
not your own computer.

---

## Step 5 — Install the tools

Run these on the server, one block at a time.

### 5a. Update the system

```bash
sudo apt update && sudo apt upgrade -y
```
(If a purple screen appears about restarting services, press **Tab** to highlight
**OK**, then Enter.)

### 5b. Install Node.js 20 and Git

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git
```

Verify:
```bash
node --version   # should print v20.x
npm --version
git --version
```

### 5c. Install Nginx (the web front door)

```bash
sudo apt install -y nginx
```

### 5d. Install PM2 (keeps the backend running)

```bash
sudo npm install -g pm2
```

---

## Step 6 — Get Hashi's code onto the server

You need your code on GitHub first — if you haven't done that, follow **Step 1** of the
[free deployment guide](01-free-deployment.md#step-1--put-your-code-on-github), then
come back.

On the server:

```bash
cd ~
git clone https://github.com/yourname/hashi.git
cd hashi
```

(Replace the URL with your repo. If the repo is **private**, GitHub will ask for a
username and a **personal access token** — create one at
<https://github.com/settings/tokens> with "repo" scope and paste it as the password.)

---

## Step 7 — Build Hashi

Still in `~/hashi` on the server:

```bash
npm install
npm run build:shared
npm run build --workspace @hashi/api
npm run build --workspace @hashi/web
```

- This installs dependencies and compiles both apps. On the Ampere VM it takes a few
  minutes.
- The frontend's static files are produced in `apps/web/dist`.
- The backend's compiled server is in `apps/api/dist`.

> If `npm install` is killed for low memory on a tiny (1 GB) AMD shape, add swap:
> ```bash
> sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
> ```
> Then re-run the build. (Not needed on the recommended Ampere shape.)

Create the backend's environment file:

```bash
nano apps/api/.env
```

Paste this (it works **without a database**). Use **Ctrl+O** then Enter to save,
**Ctrl+X** to exit:

```
NODE_ENV=production
API_PORT=3001
PERSISTENCE=memory
AI_PROVIDER=null
RESUME_PARSER=local
WEB_URL=http://140.238.x.x
API_URL=http://140.238.x.x
JWT_ACCESS_SECRET=change-this-to-a-long-random-string
JWT_REFRESH_SECRET=change-this-to-another-long-random-string
```

Replace `140.238.x.x` with your server's public IP (or your domain later), and put two
different long random strings for the JWT secrets.

> To enable AI narration, set `AI_PROVIDER=gemini` and add `GEMINI_API_KEY=...`.
> To persist data, do Step 8 and set `PERSISTENCE=prisma` + `DATABASE_URL`/`DIRECT_URL`.

---

## Step 8 — (Optional) Set up the Postgres database

Skip this to run on the in-memory store. Do it for persistent data.

### 8a. Install Postgres

```bash
sudo apt install -y postgresql
```

### 8b. Create a database and user

```bash
sudo -u postgres psql
```
You're now in the Postgres prompt (`postgres=#`). Run these (pick your own password):

```sql
CREATE DATABASE hashi;
CREATE USER hashi_user WITH ENCRYPTED PASSWORD 'your_db_password';
GRANT ALL PRIVILEGES ON DATABASE hashi TO hashi_user;
\c hashi
GRANT ALL ON SCHEMA public TO hashi_user;
\q
```

### 8c. Point Hashi at it

Edit the env file again (`nano apps/api/.env`) and set:

```
PERSISTENCE=prisma
DATABASE_URL=postgresql://hashi_user:your_db_password@localhost:5432/hashi
DIRECT_URL=postgresql://hashi_user:your_db_password@localhost:5432/hashi
```

### 8d. Create the tables

```bash
cd ~/hashi
npx prisma migrate deploy --schema apps/api/prisma/schema.prisma
```

---

## Step 9 — Run the backend forever with PM2

```bash
cd ~/hashi
pm2 start apps/api/dist/main.js --name hashi-api
pm2 save
pm2 startup
```

- `pm2 startup` prints **one command** starting with `sudo env ...`. **Copy that exact
  line, paste it, and press Enter** — this makes Hashi restart automatically if the
  server reboots.
- Check it's running:
  ```bash
  pm2 status
  curl http://localhost:3001/api/v1/health
  ```
  The `curl` should print `{"status":"ok",...}`.

---

## Step 10 — Serve everything with Nginx

Now we tell Nginx to serve the website and forward `/api` to the backend.

1. Create the site config:
   ```bash
   sudo nano /etc/nginx/sites-available/hashi
   ```
2. Paste this **exactly** (replace `140.238.x.x` with your IP or domain):

   ```nginx
   server {
       listen 80;
       server_name 140.238.x.x;

       # Serve the built React frontend
       root /home/ubuntu/hashi/apps/web/dist;
       index index.html;

       # Forward API calls to the Node backend
       location /api/ {
           proxy_pass http://127.0.0.1:3001;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }

       # Single-page-app routing: send everything else to index.html
       location / {
           try_files $uri $uri/ /index.html;
       }
   }
   ```
   Save (**Ctrl+O**, Enter) and exit (**Ctrl+X**).

3. Enable the site and remove the default:
   ```bash
   sudo ln -s /etc/nginx/sites-available/hashi /etc/nginx/sites-enabled/
   sudo rm -f /etc/nginx/sites-enabled/default
   sudo nginx -t        # should say "syntax is ok" / "test is successful"
   sudo systemctl restart nginx
   ```

4. Let Nginx read the frontend files in your home folder:
   ```bash
   chmod o+x /home/ubuntu
   ```

Because the frontend calls the backend at the **same address under `/api`**, set the
frontend's API URL accordingly and rebuild it:

```bash
cd ~/hashi
echo "VITE_API_URL=http://140.238.x.x" > apps/web/.env.local
npm run build --workspace @hashi/web
```

(Replace the IP. If you add a domain in Step 12, use `https://yourdomain` instead and
rebuild again.)

---

## Step 11 — Open the firewall inside the server

Oracle's Ubuntu images keep a **second, internal firewall** (iptables) that blocks ports
even after Step 3. Open 80 and 443 on the server itself:

```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

(If `netfilter-persistent` isn't found, run `sudo apt install -y iptables-persistent`
first — accept the prompts to save current rules — then re-run the save command.)

**Now open your site:** in a browser go to

```
http://140.238.x.x
```

You should see Hashi. Click **Try the live demo**. 🎉 It's live on your own server,
always on.

---

## Step 12 — (Optional) A free domain + HTTPS

An IP address works, but a real domain with `https://` looks far more professional and
is required for "Sign in with LinkedIn".

### 12a. Get a free domain

- Free options: a subdomain from <https://www.duckdns.org> (e.g. `hashi.duckdns.org`),
  or a cheap/free domain from providers like Freenom alternatives, or any domain you own.
- Point the domain's **A record** to your server's **public IP** (each provider has a
  DNS settings page). With DuckDNS you just type your IP into their dashboard.

### 12b. Update Nginx + env for the domain

1. Edit the Nginx config (`sudo nano /etc/nginx/sites-available/hashi`) and change
   `server_name 140.238.x.x;` to `server_name yourdomain.com;`. Save, then:
   ```bash
   sudo nginx -t && sudo systemctl restart nginx
   ```
2. Update the backend env (`nano ~/hashi/apps/api/.env`): set `WEB_URL` and `API_URL`
   to `https://yourdomain.com`, then restart it: `pm2 restart hashi-api`.
3. Rebuild the frontend pointing at the domain:
   ```bash
   cd ~/hashi
   echo "VITE_API_URL=https://yourdomain.com" > apps/web/.env.local
   npm run build --workspace @hashi/web
   ```

### 12c. Get a free HTTPS certificate (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

- Answer the prompts (enter an email, agree to terms). When asked, choose to
  **redirect HTTP to HTTPS**.
- Certbot edits Nginx for you and auto-renews the certificate. Your site is now
  `https://yourdomain.com`. 🔒

> Remember to also add port **443** in the Oracle Security List (Step 3) and the
> internal firewall (Step 11) — this guide already did both.

---

## Step 13 — Updating Hashi later

When you change code and push to GitHub, update the server:

```bash
cd ~/hashi
git pull
npm install
npm run build:shared
npm run build --workspace @hashi/api
npm run build --workspace @hashi/web
pm2 restart hashi-api
sudo systemctl reload nginx
```

That's the full update cycle. The frontend is static (served by Nginx), so rebuilding
`@hashi/web` is enough for UI changes; restart `hashi-api` for backend changes.

---

## Troubleshooting

**Browser shows "can't connect" / times out at `http://your-ip`.**
- A port is still blocked. Re-check **both** firewalls: Oracle Security List (Step 3)
  **and** the server's iptables (Step 11). Both must allow 80/443.

**Nginx shows "502 Bad Gateway".**
- The backend isn't running or isn't on port 3001. Check `pm2 status` and
  `curl http://localhost:3001/api/v1/health`. View backend logs with
  `pm2 logs hashi-api`.

**Website loads but the demo/login fails (CORS or network error).**
- The frontend's `VITE_API_URL` must match how you reach the site. If you visit
  `http://your-ip`, the value should be `http://your-ip` (and rebuild the frontend after
  changing it). Also confirm `WEB_URL` in `apps/api/.env` matches, then `pm2 restart
  hashi-api`.

**`sudo nginx -t` reports an error.**
- You likely mistyped the config. Re-open `/etc/nginx/sites-available/hashi` and compare
  against Step 10 carefully (every `;` and `}` matters).

**Permission denied / blank page from Nginx.**
- Run `chmod o+x /home/ubuntu` so Nginx can traverse into your home directory, and make
  sure `apps/web/dist` exists (run the web build).

**The build runs out of memory (process "Killed").**
- Add swap (see the note in Step 7) or use a larger Ampere shape (more RAM is free).

**I forgot/lost my SSH key.**
- You can't recover it. In the Oracle console you can still access the instance via
  **Console connection**, or recreate the instance. Always back up the `.key` file.

---

## Free-tier summary

| Resource | Always Free allowance | What we used |
|----------|----------------------|--------------|
| Ampere A1 compute | 4 OCPU + 24 GB RAM total | 2 OCPU + 12 GB (one VM) |
| Block storage | 200 GB total | Default boot volume (~47 GB) |
| Outbound data | 10 TB/month | Plenty |
| Public IP | 1 ephemeral/instance | 1 |

Staying on these shapes keeps your bill at **₹0** indefinitely. Unlike the Render free
tier, this server **never sleeps** — ideal once you have a card and want a fast,
always-on demo.
