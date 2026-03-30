# Lighthouse — Production Deployment Guide

This guide covers everything needed to go from a fresh `git clone` to a live
Shopify app running at `https://lighthouse.unth.ai`.

---

## Section 1: Prerequisites

Before starting, ensure you have:

- **Shopify Partner account** at https://partners.shopify.com
- **VPS** at `root@31.97.139.175` with Docker, Docker Compose, and Traefik already
  running (the existing setup used by root-dashboard-backend-1 and root-kado-next-1)
- **GitHub repo** `unthai/lighthouse` — already created and contains this codebase
- **Domain** `lighthouse.unth.ai` pointing to the VPS IP (`31.97.139.175`)
  — add an A record in your DNS provider if not already done
- **SSH key** at `~/.ssh/dashboard-admin_id_ed25519` with access to the VPS
- **Shopify CLI** installed locally: `npm install -g @shopify/cli@latest`

The VPS already runs:
- Traefik (reverse proxy with Let's Encrypt TLS) on the `root_default` Docker network
- PostgreSQL container (`root-postgres-1`) accessible as hostname `postgres`
  inside the `root_default` network
- `dashboard_user` Postgres user with access to create/use databases

---

## Section 2: Shopify App Setup

### 2.1 Create the app in Partner Dashboard

1. Go to https://partners.shopify.com → Apps → **Create app**
2. Select **Create app manually**
3. **App name:** `Lighthouse — AI Readiness Audit`
4. Click **Create app**

### 2.2 Get your credentials

On the app page, go to **API credentials**:

- Copy **Client ID** (also called API key)
- Copy **Client secret** (also called API secret key)

### 2.3 Configure URLs in Partner Dashboard

Under **App setup**:

- **App URL:** `https://lighthouse.unth.ai`
- **Allowed redirection URLs:** Add all three:
  - `https://lighthouse.unth.ai/auth/callback`
  - `https://lighthouse.unth.ai/auth/shopify/callback`
  - `https://lighthouse.unth.ai/api/auth/callback`

### 2.4 Update shopify.app.toml

Edit `shopify.app.toml` and replace `YOUR_SHOPIFY_CLIENT_ID` with the
Client ID you copied in step 2.2:

```toml
client_id = "abc123youractualclientid"
```

### 2.5 Push config to Shopify

```bash
npx shopify app config push
```

This syncs `shopify.app.toml` to the Partner Dashboard and validates the
client_id. You should see a success message with no errors.

---

## Section 3: Database Setup

The `lighthouse` PostgreSQL database must exist on the VPS before the first
deploy. Run this once:

```bash
ssh -i ~/.ssh/dashboard-admin_id_ed25519 \
  -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl \
  root@31.97.139.175 \
  "psql -U postgres -c \"CREATE DATABASE lighthouse OWNER dashboard_user;\""
```

If the command returns `already exists`, you are good to proceed.

Prisma migrations run automatically on container start via the `CMD` in
`Dockerfile`:

```
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start"]
```

No manual migration step is needed after the first deploy.

---

## Section 4: Environment Variables

### 4.1 Create .env.production locally

```bash
cp .env.production.example .env.production
```

Open `.env.production` and fill in every value:

| Variable | Where to get it |
|---|---|
| `SHOPIFY_API_KEY` | Partners Dashboard → API credentials → Client ID |
| `SHOPIFY_API_SECRET` | Partners Dashboard → API credentials → Client secret |
| `SHOPIFY_APP_URL` | Always `https://lighthouse.unth.ai` |
| `DATABASE_URL` | Use format below (password provided separately) |
| `GEMINI_API_KEY` | https://aistudio.google.com/app/apikey |
| `SESSION_SECRET` | Run: `openssl rand -hex 32` |
| `MOCK_MODE` | `false` for production |
| `NODE_ENV` | `production` |
| `PORT` | `3000` |

The `DATABASE_URL` for production:
```
DATABASE_URL=postgresql://dashboard_user:THEPASSWORD@postgres:5432/lighthouse
```

Note: The hostname is `postgres` (Docker network alias), not `localhost`.

### 4.2 Copy .env.production to VPS

**Do this before every deploy that includes env changes.**

```bash
rsync -avz \
  -e "ssh -i ~/.ssh/dashboard-admin_id_ed25519 -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl" \
  .env.production \
  root@31.97.139.175:/root/lighthouse/.env
```

The `docker-compose.prod.yml` uses `env_file: .env` to load this file.

---

## Section 5: First Deploy

### 5.1 Rsync source to VPS

```bash
rsync -avz --delete \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='build' \
  --exclude='*.db' \
  --exclude='.env' \
  --exclude='shopify.app.project-lighthouse.toml' \
  -e "ssh -i ~/.ssh/dashboard-admin_id_ed25519 -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl" \
  "/path/to/lighthouse/" \
  "root@31.97.139.175:/root/lighthouse/"
```

Replace `/path/to/lighthouse/` with your local project path.

### 5.2 Build and start the container

```bash
ssh -i ~/.ssh/dashboard-admin_id_ed25519 \
  -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl \
  root@31.97.139.175 \
  "cd /root/lighthouse && docker compose -f docker-compose.prod.yml build && docker compose -f docker-compose.prod.yml up -d"
```

The build takes 3-5 minutes on first run (npm install + Prisma generate + Remix build).

### 5.3 Verify the container started

```bash
ssh -i ~/.ssh/dashboard-admin_id_ed25519 \
  -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl \
  root@31.97.139.175 \
  "docker logs lighthouse-app --tail 30"
```

You should see:
```
Running migrations...
Remix App Server started at http://localhost:3000
```

---

## Section 6: Verify the Deployment

### 6.1 Health check

```bash
curl -I https://lighthouse.unth.ai/api/health
```

Expected response:
```
HTTP/2 200
content-type: application/json
```

### 6.2 Check TLS certificate

```bash
curl -v https://lighthouse.unth.ai/api/health 2>&1 | grep "SSL certificate"
```

Should show a valid Let's Encrypt certificate issued by Traefik's `mytlschallenge`
cert resolver.

### 6.3 Check container is running

```bash
ssh VPS 'docker ps | grep lighthouse'
```

Expected output: `lighthouse-app ... Up X minutes`

---

## Section 7: Install the App on a Shopify Store

### 7.1 Direct install URL

Use this URL to install the app on any Shopify store (replace `STORE` and
`YOUR_CLIENT_ID` with actual values):

```
https://STORE.myshopify.com/admin/oauth/authorize?client_id=YOUR_CLIENT_ID&scope=read_products,write_products,read_metaobjects,read_content,write_metafields&redirect_uri=https://lighthouse.unth.ai/auth/callback
```

For the KADO Japan dev store:
```
https://rgm0e1-u1.myshopify.com/admin/oauth/authorize?client_id=YOUR_CLIENT_ID&scope=read_products,write_products,read_metaobjects,read_content,write_metafields&redirect_uri=https://lighthouse.unth.ai/auth/callback
```

### 7.2 Verify install succeeds

After completing OAuth:
1. You should land on the Lighthouse dashboard inside Shopify Admin
2. Click on a product to run an AI audit
3. The audit should return scores and recommendations (or mock data if `MOCK_MODE=true`)

---

## Section 8: Subsequent Deploys

After the first deploy, use this two-step process for all updates:

### 8.1 Rsync updated source

```bash
rsync -avz --delete \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='build' \
  --exclude='*.db' \
  --exclude='.env' \
  --exclude='shopify.app.project-lighthouse.toml' \
  -e "ssh -i ~/.ssh/dashboard-admin_id_ed25519 -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl" \
  "/path/to/lighthouse/" \
  "root@31.97.139.175:/root/lighthouse/"
```

### 8.2 Rebuild and restart

```bash
ssh -i ~/.ssh/dashboard-admin_id_ed25519 \
  -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl \
  root@31.97.139.175 \
  "cd /root/lighthouse && docker compose -f docker-compose.prod.yml build && docker compose -f docker-compose.prod.yml up -d"
```

### 8.3 Watch logs during startup

```bash
ssh -i ~/.ssh/dashboard-admin_id_ed25519 \
  -o ControlMaster=auto -o ControlPath=/tmp/ssh-ctrl \
  root@31.97.139.175 \
  "docker logs lighthouse-app -f --tail 50"
```

Press `Ctrl+C` once you see `Remix App Server started`.

---

## Section 9: Troubleshooting

### Container won't start — migration error

If you see `Error: migrate deploy failed` in logs, the database connection may
be wrong. Verify:

1. The `lighthouse` database exists: `psql -U postgres -l | grep lighthouse`
2. `dashboard_user` can connect: `psql -U dashboard_user -d lighthouse -c '\q'`
3. The `DATABASE_URL` in `/root/lighthouse/.env` uses hostname `postgres`
   (not `localhost` or `127.0.0.1`)

### Traefik not routing traffic

If `curl -I https://lighthouse.unth.ai` returns a connection error:

1. Check the container joined `root_default`: `docker inspect lighthouse-app | grep Networks`
2. Check Traefik logs: `docker logs root-traefik-1 | grep lighthouse`
3. Ensure DNS A record for `lighthouse.unth.ai` points to `31.97.139.175`

### App installs but redirects to error page

Shopify OAuth errors usually mean a credential mismatch. Verify:

1. `SHOPIFY_API_KEY` in `.env` matches `client_id` in `shopify.app.toml`
2. `SHOPIFY_API_SECRET` in `.env` matches the secret from Partner Dashboard
3. The redirect URLs in Partner Dashboard match exactly (no trailing slashes)

---

## Section 10: Security Notes

- Never commit `.env`, `.env.production`, or any file with real secrets to git
- The `shopify.app.project-lighthouse.toml` file (local dev state) is in `.gitignore`
- The `SHOPIFY_API_SECRET` and `SESSION_SECRET` must be rotated if exposed
- Run `openssl rand -hex 32` to generate a new `SESSION_SECRET`
- The Dockerfile does not bake secrets into the image — all secrets are
  injected at runtime via the `.env` file through `env_file: .env`
