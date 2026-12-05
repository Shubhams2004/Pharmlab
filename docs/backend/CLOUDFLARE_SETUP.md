# Cloudflare Provisioning, Migration & Deployment Guide

All services used in PharmaLab operate within Cloudflare and Firebase free tiers.

## Architecture Separation (Frontend Pages vs. Backend Worker)

PharmaLab maintains two completely independent Cloudflare deployment targets:

- **Frontend (Cloudflare Pages — `/wrangler.toml`)**
  - Stack: React 18 + Vite 5.4.21 + Tailwind CSS + `vite-plugin-pwa` (Workbox offline PWA)
  - Build command: `bun run build`
  - Build output directory: `dist`
  - Uses Cloudflare Pages static hosting (`pages_build_output_dir = "dist"`). Do **not** deploy the frontend through Cloudflare Workers Builds / `wrangler deploy --autoconfig` (which expects Vite 6+/7+ for framework SSR adapters and is unnecessary for static Pages).
- **Backend API (Cloudflare Workers — `/worker/wrangler.toml`)**
  - Worker names: `pharmlab-api` (development) and `pharmlab-api-prod` (production)
  - Entrypoint: `worker/src/index.ts`
  - Bindings: Cloudflare D1 (`DB`) + Cloudflare R2 (`STORAGE`) + Firebase ID Token verification (`FIREBASE_PROJECT_ID`)
  - All backend scripts in `package.json` explicitly pass `--config worker/wrangler.toml`.

---

## 1. Authenticate Wrangler with Cloudflare

Interactive browser login (recommended locally):
```bash
npx wrangler login
npx wrangler whoami
```
*(In headless CI environments, export `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as encrypted CI secrets — never commit credentials.)*

## 2. Check Existing & Provision Cloudflare D1 Databases

Check existing databases first to avoid duplicates:
```bash
npx wrangler d1 list
```
Create missing databases only:
```bash
npx wrangler d1 create pharmlab-db-dev
npx wrangler d1 create pharmlab-db-prod
```
Copy each returned `database_id` UUID into `worker/wrangler.toml`:
- Development (`[[d1_databases]]` -> `database_name = "pharmlab-db-dev"`)
- Production (`[[env.production.d1_databases]]` -> `database_name = "pharmlab-db-prod"`)

## 3. Check Existing & Provision Cloudflare R2 Buckets

Check existing buckets first to avoid duplicates:
```bash
npx wrangler r2 bucket list
```
Create missing buckets (private by default — do **not** enable public access):
```bash
npx wrangler r2 bucket create pharmlab-resources-dev
npx wrangler r2 bucket create pharmlab-resources-prod
```

## 4. Check Migration History & Apply D1 Migrations

Check migration status before applying:
```bash
npx wrangler d1 migrations list pharmlab-db-dev --config worker/wrangler.toml --local
npx wrangler d1 migrations list pharmlab-db-dev --config worker/wrangler.toml --remote
npx wrangler d1 migrations list pharmlab-db-prod --config worker/wrangler.toml --remote --env production
```
Apply pending migrations:
```bash
npm run d1:migrate:local
npm run d1:migrate:dev:remote
npm run d1:migrate:prod:remote
```
Verify tables and indexes after migrating:
```bash
npx wrangler d1 execute pharmlab-db-dev --config worker/wrangler.toml --remote --command "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY type, name;"
npx wrangler d1 execute pharmlab-db-prod --config worker/wrangler.toml --remote --env production --command "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY type, name;"
```

## 5. Obtain & Configure `FIREBASE_PROJECT_ID`

No Firebase service-account private key is required. To find your Firebase Project ID:
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project.
2. Click the gear icon (**Project settings**) -> **General**.
3. Copy the **Project ID** (e.g., `pharmlab-app-12345`, **not** the display name or Project number).

Configure it safely on the **Backend Worker only**:
- **Local `wrangler dev`** — create `worker/.dev.vars` (git-ignored):
  ```ini
  FIREBASE_PROJECT_ID=your-actual-firebase-project-id
  ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
  ```
- **Deployed Workers** — set `FIREBASE_PROJECT_ID` as a Worker secret per environment:
  ```bash
  npx wrangler secret put FIREBASE_PROJECT_ID --config worker/wrangler.toml --env ""
  npx wrangler secret put FIREBASE_PROJECT_ID --config worker/wrangler.toml --env production
  ```
  *(Optional: if you enable AI-grounded synthesis in B3, set `GEMINI_API_KEY` the same way on the Worker — never on the frontend.)*

## 6. Deploy Backend Worker & Verify Live Endpoints

Deploy Development first:
```bash
npm run worker:typecheck
npm run worker:build
npm run worker:test
npm run worker:deploy:dev
```
Verify Development Worker URL (`https://pharmlab-api.<your-subdomain>.workers.dev`):
```bash
curl -s https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/health
curl -s https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/system
curl -s https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/resources
curl -i https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/users/me
```

After Development verification passes and `ALLOWED_ORIGINS`, `database_id`, and `FIREBASE_PROJECT_ID` are confirmed, deploy Production:
```bash
npm run worker:build:prod
npm run worker:deploy:prod
```
Production Worker URL format: `https://pharmlab-api-prod.<your-subdomain>.workers.dev`

## 7. Deploy Frontend to Cloudflare Pages (`VITE_API_BASE_URL`)

Existing `localStorage` and `IndexedDB` workflows continue working 100% offline whenever `VITE_API_BASE_URL` is unset.

- **Local dev**: create `.env.local` (git-ignored) with:
  ```ini
  VITE_API_BASE_URL=http://localhost:8787
  ```
  or your deployed development Worker URL.
- **Cloudflare Pages Dashboard (Git Integration — Recommended)**:
  1. Go to **Workers & Pages -> Create -> Pages -> Connect to Git** *(use **Pages**, not Workers Builds; Workers Builds defaults to `npx wrangler deploy`, which fails on the root Pages `wrangler.toml` with `Missing entry-point to Worker script or to assets directory`)*.
  2. **Framework preset**: `None` (or `Vite` with custom build settings below).
  3. **Build command**: `bun run build`
  4. **Build output directory**: `dist`
  5. **Root directory**: `/` *(leave empty / root)*
  6. **Environment variables (Build)**: `VITE_API_BASE_URL=https://pharmlab-api-prod.<your-subdomain>.workers.dev` *(leave empty for standalone offline mode; never put backend secrets here)*.
  7. Ensure your Cloudflare Pages origin (`https://<project>.pages.dev` or custom domain) is included in `ALLOWED_ORIGINS` under `[env.production.vars]` inside `worker/wrangler.toml`.
- **If an existing Cloudflare Build pipeline runs a custom Deploy command**:
  Replace `npx wrangler deploy` with:
  ```bash
  bun run pages:deploy
  ```
  (which runs `wrangler pages deploy dist --project-name pharmlab`). Never use `npx wrangler deploy` for the frontend.
- **CLI Frontend Deploy (Direct Upload to Pages)**:
  ```bash
  bun install --frozen-lockfile
  bun run build
  bun run pages:deploy
  ```
