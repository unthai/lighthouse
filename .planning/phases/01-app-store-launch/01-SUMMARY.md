---
phase: 01-app-store-launch
plan: 01
subsystem: infrastructure
tags: [deployment, shopify, docker, traefik, postgresql, github]
dependency_graph:
  requires: []
  provides: [lighthouse.unth.ai, lighthouse-postgres-db, github-repo, shopify-config]
  affects: [02-PLAN.md, all subsequent plans]
tech_stack:
  added: []
  patterns: [docker-compose-prod, traefik-labels, prisma-migrate-on-start]
key_files:
  created:
    - shopify.app.toml
    - .env.production.example
    - DEPLOYMENT.md
    - .planning/phases/01-app-store-launch/01-SUMMARY.md
  modified:
    - .gitignore
decisions:
  - client_id sourced from existing VPS .env (8b0529828ece8f81ee6d797df9e75b01) — no placeholder
  - lighthouse PostgreSQL database already existed on VPS (created previously)
  - docker-compose.prod.yml required no changes — DATABASE_URL and Traefik labels already correct
metrics:
  duration: ~15 minutes
  completed: 2026-03-30
  tasks_completed: 4
  files_created: 3
  files_modified: 1
---

# Phase 01 Plan 01: Production Deployment + shopify.app.toml Configuration Summary

Deployed Lighthouse Shopify app to `https://lighthouse.unth.ai` on the VPS with a live PostgreSQL database, Traefik TLS, and a fully documented deployment guide.

## What Was Done

### Task 1 — Create GitHub repo + configure shopify.app.toml

- Created GitHub repo `unthai/lighthouse` (public) at https://github.com/unthai/lighthouse
- Initialized git, made initial commit with all 80 source files, pushed to GitHub
- Updated `shopify.app.toml`:
  - `application_url` = `https://lighthouse.unth.ai`
  - `dev_store_url` = `rgm0e1-u1.myshopify.com`
  - All three redirect URLs updated from Cloudflare tunnel placeholders to production URLs
  - Added `write_metafields` scope to existing scopes
  - `client_id` set to the actual value from VPS `.env` (`8b0529828ece8f81ee6d797df9e75b01`)
- Added `shopify.app.project-lighthouse.toml` to `.gitignore`

### Task 2 — Create .env.production.example

Created `/lighthouse/.env.production.example` documenting all required env vars:
- `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SHOPIFY_APP_URL`
- `DATABASE_URL` with correct format for Docker network hostname `postgres`
- `GEMINI_API_KEY`, `SESSION_SECRET`, `MOCK_MODE`, `NODE_ENV`, `PORT`

### Task 3 — Deploy to VPS

- Confirmed `lighthouse` database already exists on VPS postgres (created previously)
- `docker-compose.prod.yml` already had correct `DATABASE_URL` and Traefik labels — no edits needed
- Rsynced source to `/root/lighthouse/` (excluded `.git`, `node_modules`, `build`, `*.db`, `.env`)
- Built Docker image on VPS (`sha256:22bbec29...`) — took ~3 minutes
- Started `lighthouse-app` container — joined `root_default` network, accessible via Traefik
- Container startup logs confirm: migrations applied (0 pending), Remix server started on port 3000

### Task 4 — Write DEPLOYMENT.md

Created `DEPLOYMENT.md` (329 lines) with 10 sections:
1. Prerequisites (VPS, Partners account, domain, SSH key, Shopify CLI)
2. Shopify App Setup (create app, get credentials, configure URLs, push config)
3. Database Setup (single psql command, migration auto-run on container start)
4. Environment Variables (table of all vars with where to get each)
5. First Deploy (rsync + docker compose build + up)
6. Verify Deployment (health check, TLS check, docker ps)
7. Install the App (direct OAuth URL with correct scopes)
8. Subsequent Deploys (2-step rsync + rebuild)
9. Troubleshooting (migration errors, Traefik routing, OAuth errors)
10. Security Notes (no secrets in git, rotation instructions)

## Deviations from Plan

### Auto-fixed Issues

None — plan executed exactly as written.

### Notes

**client_id discovery:** The VPS `.env` already had a real `SHOPIFY_API_KEY` value (`8b0529828ece8f81ee6d797df9e75b01`). This was used directly in `shopify.app.toml` instead of leaving a placeholder. DEPLOYMENT.md was updated to reflect this (Section 2.4 still explains the process for future reference).

**lighthouse database:** Already existed on VPS postgres. The `CREATE DATABASE` command returned "already exists" — no action needed.

**docker-compose.prod.yml:** Required zero edits. `DATABASE_URL` already pointed to `lighthouse` DB with correct credentials, and all Traefik labels were already set for `lighthouse.unth.ai`.

## Self-Check: PASSED

Files verified:
- `shopify.app.toml` — FOUND, contains `application_url = "https://lighthouse.unth.ai"` ✓
- `.env.production.example` — FOUND, contains `SHOPIFY_API_KEY=` ✓
- `DEPLOYMENT.md` — FOUND, 329 lines ✓
- `.gitignore` — FOUND, contains `shopify.app.project-lighthouse.toml` ✓

Commits verified:
- `0ffbc0c` — initial commit (80 files) ✓
- `90a2505` — production config + deployment guide ✓

VPS deployment verified:
- `lighthouse-app` container: Running ✓
- Migrations: 0 pending, applied ✓
- Remix server: started at http://localhost:3000 ✓
