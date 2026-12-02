# Cloudflare Provisioning, Migration & Deployment Guide (B1.1)

All services used in PharmaLab operate within Cloudflare and Firebase free tiers.

## Current Provisioning & Configuration Status

- **Local Development Emulation (Verified)**:
  - `migrations/0001_initial_schema.sql` applied cleanly to local Miniflare D1 (`pharmlab-db-dev`).
  - Worker TypeScript check (`npm run worker:typecheck`), dry-run builds (`npm run worker:build`, `npm run worker:build:prod`), and end-to-end verification tests (`npm run worker:test`) pass.
- **Remote Cloudflare Account (Requires User Authentication)**:
  - `npx wrangler whoami` shows Wrangler is not yet authenticated in this environment (`CLOUDFLARE_API_TOKEN` / OAuth session absent).
  - Remote D1 databases (`pharmlab-db-dev`, `pharmlab-db-prod`), R2 buckets (`pharmlab-resources-dev`, `pharmlab-resources-prod`), and Workers (`pharmlab-api`, `pharmlab-api-prod`) cannot be provisioned remotely until you authenticate.
- **Firebase Authentication (`FIREBASE_PROJECT_ID`)**:
  - Not yet configured (`""` in `wrangler.toml`). Authenticated routes fail closed with `503 AUTH_NOT_CONFIGURED` until a real Firebase Project ID is supplied.

---

## 1. Authenticate Wrangler with Cloudflare

Interactive browser login (recommended locally):
```bash
npx wrangler login
npx wrangler whoami
```
*(In headless CI environments, export `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` instead without committing them.)*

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
Copy each returned `database_id` UUID into `wrangler.toml`:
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
npx wrangler d1 migrations list pharmlab-db-dev --local
npx wrangler d1 migrations list pharmlab-db-dev --remote
npx wrangler d1 migrations list pharmlab-db-prod --remote --env production
```
Apply pending migrations:
```bash
npm run d1:migrate:local
npm run d1:migrate:dev:remote
npm run d1:migrate:prod:remote
```
Verify tables and indexes after migrating:
```bash
npx wrangler d1 execute pharmlab-db-dev --remote --command "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY type, name;"
npx wrangler d1 execute pharmlab-db-prod --remote --env production --command "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'index') ORDER BY type, name;"
```

## 5. Obtain & Configure `FIREBASE_PROJECT_ID`

No Firebase service-account private key is required. To find your Firebase Project ID:
1. Open the [Firebase Console](https://console.firebase.google.com/) and select your project.
2. Click the gear icon (**Project settings**) -> **General**.
3. Copy the **Project ID** (e.g., `pharmlab-app-12345`, **not** the display name or Project number).

Configure it safely:
- **Local `wrangler dev`** — create `.dev.vars` (git-ignored):
  ```ini
  FIREBASE_PROJECT_ID=your-actual-firebase-project-id
  ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
  ```
- **Deployed Workers** — either set `FIREBASE_PROJECT_ID` as a Worker variable/secret per environment:
  ```bash
  npx wrangler secret put FIREBASE_PROJECT_ID --env ""
  npx wrangler secret put FIREBASE_PROJECT_ID --env production
  ```
  *(Note: If you set `FIREBASE_PROJECT_ID` via `wrangler secret put`, remove or keep `FIREBASE_PROJECT_ID = ""` omitted from `[vars]` in `wrangler.toml` so secrets aren't overwritten by empty `[vars]`.)*

## 6. Deploy Workers & Verify Live Endpoints

Deploy Development first:
```bash
npm run worker:typecheck
npm run worker:deploy:dev
```
Verify Development Worker URL (`https://pharmlab-api.<your-subdomain>.workers.dev`):
```bash
curl -s https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/health
curl -s https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/system
curl -s https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/resources
curl -i https://pharmlab-api.<your-subdomain>.workers.dev/api/v1/users/me
```

After Development verification passes and `ALLOWED_ORIGINS` + `database_id` + `FIREBASE_PROJECT_ID` are confirmed, deploy Production:
```bash
npm run worker:deploy:prod
```
Production Worker URL format: `https://pharmlab-api-prod.<your-subdomain>.workers.dev`

## 7. Connect Frontend (`VITE_API_BASE_URL`)

Existing `localStorage` and `IndexedDB` workflows continue working 100% offline whenever `VITE_API_BASE_URL` is unset.

- **Local dev**: create `.env.local` (git-ignored) with:
  ```ini
  VITE_API_BASE_URL=http://localhost:8787
  ```
  or your deployed development Worker URL.
- **Cloudflare Pages production**:
  - Build command: `npm run build`
  - Build output directory: `dist`
  - Environment variable: `VITE_API_BASE_URL=https://pharmlab-api-prod.<your-subdomain>.workers.dev`
  - Ensure your Cloudflare Pages origin (`https://<project>.pages.dev` or custom domain) is included in `ALLOWED_ORIGINS` on `[env.production.vars]` inside `wrangler.toml`.
