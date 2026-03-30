---
phase: 01-app-store-launch
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - shopify.app.toml
  - DEPLOYMENT.md
  - .env.production.example
autonomous: true

must_haves:
  truths:
    - "App installs successfully on any Shopify store via a public URL"
    - "Production database is PostgreSQL (not SQLite)"
    - "https://lighthouse.unth.ai serves the app with valid TLS"
    - "shopify.app.toml has no placeholder values (no YOUR_SHOPIFY_API_KEY etc.)"
    - "DEPLOYMENT.md documents every step a developer needs to go from git clone to live"
  artifacts:
    - path: "shopify.app.toml"
      provides: "Production app configuration"
      contains: "application_url = \"https://lighthouse.unth.ai\""
    - path: "DEPLOYMENT.md"
      provides: "Full production setup guide"
      min_lines: 80
    - path: ".env.production.example"
      provides: "Required env vars template"
      contains: "SHOPIFY_API_KEY"
  key_links:
    - from: "shopify.app.toml"
      to: "Shopify Partner Dashboard"
      via: "client_id matches partner app"
      pattern: "client_id = "
    - from: "docker-compose.prod.yml"
      to: "lighthouse database"
      via: "DATABASE_URL"
      pattern: "postgresql.*lighthouse"
---

# Plan: Production Deployment + shopify.app.toml Configuration

## Goal

Deploy Lighthouse to https://lighthouse.unth.ai on the existing VPS (root@31.97.139.175) and configure shopify.app.toml with real credentials so the app is installable by any Shopify merchant.

## Must-Haves

- [ ] `shopify.app.toml` has no placeholder values — all URLs point to lighthouse.unth.ai
- [ ] App runs behind Traefik at https://lighthouse.unth.ai (docker-compose.prod.yml already has this config)
- [ ] PostgreSQL database named `lighthouse` exists on VPS postgres instance
- [ ] `npx prisma migrate deploy` runs on container start (already in Dockerfile CMD)
- [ ] DEPLOYMENT.md covers every step from first git clone to live install on a Shopify store

## Tasks

<task id="1" wave="1">
### Create GitHub repo + configure shopify.app.toml with production values

**File:** `shopify.app.toml`

**Action:** Edit

**Details:**

**First — Create the GitHub repository:**
```bash
gh repo create unthai/lighthouse --public --source . --push
```
Run this before any other step. This establishes the remote origin required for subsequent VPS deploys.

**Then — Replace all placeholder values in shopify.app.toml with production equivalents.** The developer must obtain the following from Shopify Partner Dashboard (https://partners.shopify.com) and fill them in:

1. `client_id` — from Partners Dashboard → Apps → Project Lighthouse → API credentials → Client ID
2. `application_url` — set to `https://lighthouse.unth.ai`
3. `dev_store_url` — set to the KADO Japan dev store: `rgm0e1-u1.myshopify.com`
4. `redirect_urls` — replace all three Cloudflare tunnel URLs with:
   - `https://lighthouse.unth.ai/auth/callback`
   - `https://lighthouse.unth.ai/auth/shopify/callback`
   - `https://lighthouse.unth.ai/api/auth/callback`

Also add these missing scopes needed for billing (Phase 3) — add to existing `scopes`:
- `write_metafields` — needed to apply auto-fix mutations via api.apply-mutation.tsx

Final `scopes` line: `scopes = "read_products,write_products,read_metaobjects,read_content,write_metafields"`

Also add `shopify.app.project-lighthouse.toml` to `.gitignore` — it contains local dev state and should not be committed.

After editing, run locally to validate:
```bash
npx shopify app config push
```
This pushes the config to the Shopify Partner Dashboard and confirms client_id is valid.
</task>

<task id="2" wave="1">
### Create .env.production.example

**File:** `.env.production.example`

**Action:** Create

**Details:**

Create a template documenting all required environment variables for production. This file IS committed to git (no secrets, just keys and descriptions):

```
# Shopify App Credentials
# Get from: Partners Dashboard → Apps → Project Lighthouse → API credentials
SHOPIFY_API_KEY=
SHOPIFY_API_SECRET=
SHOPIFY_APP_URL=https://lighthouse.unth.ai

# Database (PostgreSQL)
# The lighthouse database must exist on the postgres instance
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/lighthouse

# AI Providers
# Gemini 2.5 Pro — used for semantic scoring and SimGym
GEMINI_API_KEY=

# Session secret — generate with: openssl rand -hex 32
SESSION_SECRET=

# Set to "true" to force mock mode (no API calls)
MOCK_MODE=false

# Node environment
NODE_ENV=production
PORT=3000
```
</task>

<task id="3" wave="1">
### Deploy to VPS via docker-compose.prod.yml

**File:** `docker-compose.prod.yml`, VPS deployment

**Action:** Edit + Deploy

**Details:**

`docker-compose.prod.yml` already exists with Traefik labels for `lighthouse.unth.ai`. The DATABASE_URL in the file still references `dashboard_user` credentials from a different app. Update it to use a dedicated `lighthouse` database.

**Step 1 — Create the lighthouse database on VPS:**
```bash
ssh -i ~/.ssh/dashboard-admin_id_ed25519 -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl root@31.97.139.175 \
  "psql -U postgres -c \"CREATE DATABASE lighthouse OWNER dashboard_user;\" 2>/dev/null || echo 'already exists'"
```

**Step 2 — Update docker-compose.prod.yml DATABASE_URL:**
Change line:
```
DATABASE_URL=postgresql://dashboard_user:Rk7mXp3wQn9sVfL2jYhT8cBd5eAg1uZo@postgres:5432/lighthouse
```
This is already correct in the file — the database name is already `lighthouse`. Confirm the password `Rk7mXp3wQn9sVfL2jYhT8cBd5eAg1uZo` matches the VPS postgres `dashboard_user` password.

**Step 3 — Add missing env vars to docker-compose.prod.yml environment block:**
```yaml
environment:
  - DATABASE_URL=postgresql://dashboard_user:Rk7mXp3wQn9sVfL2jYhT8cBd5eAg1uZo@postgres:5432/lighthouse
  - SHOPIFY_APP_URL=https://lighthouse.unth.ai
  - NODE_ENV=production
  - PORT=3000
  # These must be added via .env file (not hardcoded):
  # SHOPIFY_API_KEY, SHOPIFY_API_SECRET, GEMINI_API_KEY, SESSION_SECRET
```

**Step 4 — Deploy on VPS:**
```bash
# Rsync source to VPS
rsync -avz --delete \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='build' \
  --exclude='*.db' \
  -e "ssh -i ~/.ssh/dashboard-admin_id_ed25519 -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl" \
  "/Users/mathieubuglet/Library/CloudStorage/Dropbox/• UNTH.AI/PROJECTS/lighthouse/" \
  "root@31.97.139.175:/root/lighthouse/"

# Build and start on VPS
ssh -i ~/.ssh/dashboard-admin_id_ed25519 -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl root@31.97.139.175 \
  "cd /root/lighthouse && cp .env.production .env && docker compose -f docker-compose.prod.yml build && docker compose -f docker-compose.prod.yml up -d"
```

Note: The VPS already has Traefik running (used by root-dashboard-backend-1 and root-kado-next-1). The `root_default` network referenced in docker-compose.prod.yml already exists. No Traefik config changes needed.
</task>

<task id="4" wave="1">
### Write DEPLOYMENT.md

**File:** `DEPLOYMENT.md`

**Action:** Create

**Details:**

Write a step-by-step deployment guide covering:

**Section 1: Prerequisites**
- Shopify Partner account
- VPS with Docker + Traefik (describe existing setup at root@31.97.139.175)
- GitHub repo `unthai/lighthouse`
- Domain `lighthouse.unth.ai` pointing to VPS IP

**Section 2: Shopify App Setup**
1. Go to https://partners.shopify.com → Apps → Create app → Custom app
2. App name: "Lighthouse — AI Readiness Audit"
3. Copy Client ID and Client Secret
4. Set App URL to `https://lighthouse.unth.ai`
5. Add redirect URLs (list all three from shopify.app.toml)
6. Run `npx shopify app config push` to sync toml with dashboard

**Section 3: Database Setup**
```bash
# On VPS postgres instance
psql -U postgres -c "CREATE DATABASE lighthouse OWNER dashboard_user;"
```

**Section 4: Environment Variables**
- Copy `.env.production.example` to `.env.production`
- Fill in all values
- rsync `.env.production` to VPS as `/root/lighthouse/.env`

**Section 5: First Deploy**
Full rsync + docker compose commands (same as Task 3 Step 5)

**Section 6: Verify**
```bash
curl -I https://lighthouse.unth.ai/api/health
# Expect: HTTP/2 200
```

**Section 7: Shopify App Install URL**
```
https://STORE.myshopify.com/admin/oauth/authorize?client_id=YOUR_CLIENT_ID&scope=read_products,write_products,read_metaobjects,read_content,write_metafields&redirect_uri=https://lighthouse.unth.ai/auth/callback
```

**Section 8: Subsequent Deploys**
```bash
# From local machine:
rsync [same flags as above] ... root@31.97.139.175:/root/lighthouse/
ssh VPS 'cd /root/lighthouse && docker compose -f docker-compose.prod.yml build && docker compose -f docker-compose.prod.yml up -d'
```
</task>

## Verification

- [ ] `curl -I https://lighthouse.unth.ai/api/health` returns HTTP 200
- [ ] Install URL with production client_id successfully installs app on KADO Japan dev store
- [ ] After install, navigating to app in Shopify Admin loads the audit UI (not a 404 or auth error)
- [ ] `docker logs lighthouse-app` shows no crash errors, shows "Remix App Server started"
- [ ] `shopify.app.toml` contains `application_url = "https://lighthouse.unth.ai"` (no placeholders)
- [ ] DEPLOYMENT.md exists and has all sections described above
