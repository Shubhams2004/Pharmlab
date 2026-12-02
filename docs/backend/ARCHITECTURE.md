# PharmaLab Backend Architecture & Integration Guide (Milestone B1)

## 1. Infrastructure Stack

PharmaLab uses a modular Cloudflare edge architecture paired with the existing React + TypeScript + Vite frontend:

- **Frontend (Cloudflare Pages)**: Existing React + TypeScript + Vite SPA (`npm run build` -> `dist/`). Preserves 100% of existing client-side features, `localStorage`, and `IndexedDB` workflows when no backend is configured.
- **Backend API (Cloudflare Workers)**: Modular TypeScript Worker under `worker/src/` exposing versioned `/api/v1/*` JSON endpoints over Web Standard `Request` / `Response` and WebCrypto APIs with zero runtime dependencies.
- **Relational Database (Cloudflare D1)**: SQLite-compatible edge database bound as `DB` (`migrations/0001_initial_schema.sql`). Stores normalized users, resource catalog metadata, provenance records, library references, import job state, and audit logs.
- **Object Storage (Cloudflare R2)**: Bound as `STORAGE`. Stores actual scientific binaries (PDF textbooks, 3D GLB/GLTF assets, images) outside D1, referenced only by key and metadata in D1.

## 2. Backend Module Layout (`worker/src/`)

```
worker/
├── tsconfig.json               # Strict TypeScript config (@cloudflare/workers-types)
└── src/
    ├── index.ts                # Slim Cloudflare Worker ExportedHandler entrypoint
    ├── app.ts                  # Request pipeline (CORS -> Rate limit -> Router -> Error handler)
    ├── types/env.ts            # Env bindings, RBAC roles, AuthenticatedUser, API envelopes
    ├── config/config.ts        # Safe environment parsing & capability flags
    ├── errors/AppError.ts      # Typed HTTP error hierarchy
    ├── logging/logger.ts       # Structured JSON logger with secret/token redaction
    ├── utils/http.ts           # Response envelope builders, IP extraction, SHA-256 helper
    ├── validation/validators.ts# Input schemas, bounded pagination, slug/URL/ID checks
    ├── auth/firebaseJwt.ts     # WebCrypto RS256 Firebase ID token verifier (Google JWK)
    ├── middleware/
    │   ├── cors.ts             # Strict origin allowlist + Vary: Origin + preflight handling
    │   ├── rateLimit.ts        # Sliding-window RateLimiter contract & isolate limiter
    │   ├── requestLimits.ts    # Streaming body byte cap prior to JSON parsing
    │   ├── auth.ts             # requireAuth, authenticateOptional, requireRole, ownership checks
    │   └── errorHandler.ts     # Non-leaking JSON error responses
    ├── db/
    │   ├── d1Client.ts         # Binding guard & strictly parameterized .prepare().bind() helpers
    │   └── repositories/       # usersRepository, resourcesRepository, libraryRepository, auditRepository
    ├── storage/
    │   └── r2Service.ts        # R2 upload/head/get/delete with MIME, magic-byte, size & key confinement
    └── routes/
        ├── router.ts           # Parameterized path & method dispatcher
        ├── healthRoutes.ts     # /api/v1/health
        ├── systemRoutes.ts     # /api/v1/system
        ├── resourcesRoutes.ts  # /api/v1/resources
        ├── usersRoutes.ts      # /api/v1/users
        └── libraryRoutes.ts    # /api/v1/library
```

## 3. Frontend–Backend Communication (`src/services/api/`)

The frontend client (`PharmaLabApiClient` in `src/services/api/client.ts`) reads `VITE_API_BASE_URL`:

- **Standalone / Offline Mode**: When `VITE_API_BASE_URL` is unset or empty, `pharmalabApi.isConfigured()` returns `false` and `checkConnectivity()` returns `status: 'unconfigured'`. Existing IndexedDB and `localStorage` workflows continue uninterrupted without failing network requests.
- **Connected Mode**: When `VITE_API_BASE_URL` points to the Worker origin, requests use `AbortController` timeouts (`8000ms` default), typed JSON envelopes (`ApiSuccessEnvelope<T>` / `ApiErrorEnvelope`), and an optional `setAuthTokenProvider(() => firebaseUser.getIdToken())` hook.

## 4. Authentication & RBAC Flow

1. Client authenticates with Firebase Auth in the browser and passes `Authorization: Bearer <idToken>` on authenticated requests.
2. `worker/src/auth/firebaseJwt.ts` fetches Google's public JWK set (`https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com`) respecting `Cache-Control: max-age`.
3. WebCrypto `RSASSA-PKCS1-v1_5` (`SHA-256`) verifies signature integrity, `kid`, `alg === 'RS256'`, `exp`, `iat`, `auth_time`, `aud === FIREBASE_PROJECT_ID`, `iss === https://securetoken.google.com/<FIREBASE_PROJECT_ID>`, and non-empty `sub` (UID).
4. **Fail-Closed Guarantee**: If `FIREBASE_PROJECT_ID` is unset, authenticated endpoints return `503 AUTH_NOT_CONFIGURED` rather than simulating authentication.
5. **Authoritative Roles**: User records are keyed by verified Firebase `sub` UID; server-side roles (`student`, `contributor`, `reviewer`, `administrator`) are enforced via `requireRole()` and D1 `users.role` lookup — client payloads can never assign roles or `userId`.

## 5. Security Protections

- **CORS**: Origin allowlist via `ALLOWED_ORIGINS` with `Vary: Origin`. Wildcard `*` is rejected; unknown browser origins receive `403`.
- **SQL Injection Defense**: Zero string concatenation for values; all D1 operations pass values through `.prepare(sql).bind(...params)`.
- **Request & Upload Limits**: `MAX_REQUEST_BODY_BYTES` (default 1 MB) enforced before JSON parsing; `MAX_UPLOAD_BYTES` (default 25 MB) enforced on R2 uploads.
- **R2 Safety & Privacy**: Keys are confined to `private/<uid>/...`, `staging/<uid>/...`, or `shared/...` without traversal segments; cross-user reads/deletes on `private/` are rejected; MIME allowlist + extension match + binary magic-byte header verification (`%PDF-`, `glTF`, PNG/JPEG/WEBP) are enforced before writing to R2; served objects include `X-Content-Type-Options: nosniff` and `Content-Security-Policy: default-src 'none'`.
- **Redacted Logging**: Structured JSON logs automatically redact `authorization`, `token`, `cookie`, `secret`, `password`, and `credential` fields.
- **Audit Trail**: Sensitive writes (`resource.create`, `user.profile.update`, `library.personal.create`, `library.personal.delete`) append immutable entries to `audit_records`.
