# PharmaLab Backend API Reference (`/api/v1`)

All endpoints return a consistent JSON envelope:

**Success (`2xx`)**
```json
{
  "ok": true,
  "apiVersion": "v1",
  "requestId": "uuid",
  "timestamp": "2026-12-01T00:00:00.000Z",
  "data": {}
}
```

**Error (`4xx` / `5xx`)**
```json
{
  "ok": false,
  "apiVersion": "v1",
  "requestId": "uuid",
  "timestamp": "2026-12-01T00:00:00.000Z",
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation"
  }
}
```

## Endpoints

### System & Health
- `GET /api/v1/health` *(Public)*
  - Returns `{ status, service, version, environment, timestamp }`.
- `GET /api/v1/system` *(Public)*
  - Returns safe capability booleans (`database.configured`, `objectStorage.configured`, `authentication.configured`, `readyForAuthenticatedWrites`) and policy bounds (`supportedRoles`, `maxRequestBodyBytes`, `maxUploadBytes`, `rateLimit`). Never leaks secrets.

### Resources (`/api/v1/resources`)
- `GET /api/v1/resources` *(Public / Optional Auth)*
  - Query params: `department`, `type`, `limit` (1–100), `offset` (0–50000).
  - Unauthenticated requests receive `public` resources only; authenticated requests include `authenticated` resources. Returns `503 D1_NOT_CONFIGURED` if D1 is unbound.
- `GET /api/v1/resources/:id` *(Public / Optional Auth)*
  - Returns resource record + `resource_metadata` + `resource_source_records`. Enforces `access_level` (`public`, `authenticated`, `restricted`).
- `POST /api/v1/resources` *(Auth + Role: `contributor`, `reviewer`, `administrator`)*
  - Creates draft resource scaffold in D1 and writes an audit record.
- `GET /api/v1/resources/:id/storage` *(Public / Optional Auth)*
  - Inspects R2 `head` metadata for a linked `r2_object_key`. Returns `503 R2_NOT_CONFIGURED` if R2 is unbound.

### Users (`/api/v1/users`)
- `GET /api/v1/users/me` *(Auth Required)*
  - Verifies Firebase ID token, upserts user in D1 strictly from verified `sub` UID, and returns profile + claims summary. Returns `503 AUTH_NOT_CONFIGURED` when `FIREBASE_PROJECT_ID` is unset.
- `PUT /api/v1/users/me` *(Auth Required)*
  - Updates safe mutable profile fields (`displayName`, `department`, `semester`). Role and UID cannot be altered by client payload.
- `GET /api/v1/users` *(Auth + Role: `administrator`)*
  - Lists paginated users.

### Library & R2 Storage (`/api/v1/library`)
- `GET /api/v1/library/shared` *(Public)*
  - Lists active curated departmental references from D1 (`department`, `limit`, `offset`).
- `GET /api/v1/library/personal` *(Auth Required)*
  - Lists `personal_library_references` owned by the verified token UID.
- `POST /api/v1/library/personal` *(Auth Required)*
  - Creates a personal bookmark/reference bound strictly to `user.uid`.
- `DELETE /api/v1/library/personal/:id` *(Auth Required + Ownership or Admin)*
  - Deletes personal reference after verifying record ownership.
- `GET /api/v1/library/import-jobs` *(Auth Required)*
  - Lists import jobs requested by the authenticated user.
- `GET /api/v1/library/objects/metadata?key=...` *(Auth Required + Namespace Ownership)*
- `GET /api/v1/library/objects?key=...` *(Auth Required + Namespace Ownership)*
- `PUT /api/v1/library/objects?key=...&fileName=...` *(Auth Required + Namespace Ownership + MIME/Magic/Size Check)*
- `DELETE /api/v1/library/objects?key=...` *(Auth Required + Namespace Ownership)*
