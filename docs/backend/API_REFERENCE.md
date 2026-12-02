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

### Academic Document Ingestion Engine (`/api/v1/documents`)
- `GET /api/v1/documents` *(Public / Optional Auth)*
  - Unified catalog filters: `category` (`all`, `textbooks`, `reference_books`, `pharmacopoeias`, `practical_manuals`, `research_papers`, `official_documents`), `documentType`, `department`, `subjectCode`, `processingStatus`, `verificationStatus`, `q`, `limit`, `offset`.
- `GET /api/v1/documents/search` *(Public / Optional Auth)*
  - Cross-document `Book -> Chapter -> Section -> Topic -> Page` search (`q`, `documentType`, `department`, `subjectCode`, `topicId`, `verifiedOnly`).
- `POST /api/v1/documents` *(Auth Required)*
  - Accepts `application/json` (metadata draft) OR `multipart/form-data` (PDF upload to private R2 `private/<uid>/documents/<docId>/...` + optional synchronous server-side PDF extraction pipeline).
- `PUT /api/v1/documents/:id/upload` *(Auth + Ownership or Admin)*
  - Uploads raw `application/pdf` binary to private R2 storage with `%PDF-` signature, size, and SHA-256 checksum verification.
- `POST /api/v1/documents/:id/process` *(Auth + Ownership or Admin)*
  - Executes `Validate -> Extract -> Structure -> Index -> Review` pipeline on the stored R2 PDF, persisting chapters, pages, sections, tables, figures, scanned-PDF status, and unverified PCI syllabus topic links in D1.
- `GET /api/v1/documents/:id` *(Public / Optional Auth + Document Access Check)*
  - Returns document metadata, processing jobs, chapters, page summaries, figures, and syllabus topic mappings.
- `PATCH /api/v1/documents/:id` *(Auth + Ownership/Admin; Reviewer/Admin for `verified` or `shared_curated`/`public` promotion)*
- `DELETE /api/v1/documents/:id` *(Auth + Ownership or Admin)*
  - Removes D1 document/children and deletes stored R2 PDF + extracted figure objects.
- `GET /api/v1/documents/:id/file` *(Public / Optional Auth + Document Access Check)*
  - Streams the original PDF binary from private R2 storage for in-browser reading at exact pages.
- `GET /api/v1/documents/:id/figures/:figureId/file` *(Public / Optional Auth + Document Access Check)*
- `GET /api/v1/documents/:id/pages/:pageNumber` *(Public / Optional Auth + Document Access Check)*
- `GET /api/v1/documents/:id/chapters` & `GET /api/v1/documents/:id/sections`
- `GET /api/v1/documents/:id/topic-links`, `POST /api/v1/documents/:id/topic-links`, `PATCH /api/v1/documents/:id/topic-links/:linkId`

### Source-Grounded Academic Knowledge Engine (`/api/v1/knowledge`)
- `GET /api/v1/knowledge/filters` *(Public / Optional Auth)*
  - Returns RBAC-filtered document options, indexed chapters, and `externalAiAvailable` capability boolean (never exposes `GEMINI_API_KEY`).
- `GET /api/v1/knowledge/search` *(Public / Optional Auth)*
  - Multi-book exact keyword + pharmaceutical synonym retrieval across D1-indexed passages, preserving full source attribution (`documentTitle`, `authors`, `edition`, `chapterTitle`, `sectionHeading`, `pageNumber`, `sourceDocumentId`, `pdfPagePath`).
  - Supports query parameters: `q`, `course`, `subjectCode`, `department`, `category`, `documentType`, `documentId`, `chapterId`, `topicId`, `verifiedOnly`, `limit`, `offset`.
  - Ranks results by combined relevance + source verification/authority score, enforces `access_level` isolation (`private` visible only to owner/reviewer/admin), and surfaces scanned-PDF notices honestly.
- `POST /api/v1/knowledge/topic-context` *(Public / Optional Auth)*
  - Retrieves relevant reference books & passages for a Study Mode topic (`topicTitle`, `topicId`, `subjectCode`, `course`, `department`, `subtopics`, `keywords`, `documentIds`, `includeAiSynthesis`), generates source-grounded explanations (`simplified`, `detailed`, `definitions`, `mechanisms`, `classifications`, `importantExamConcepts`, `structuredTables`) with explicit citation metadata and honest `insufficient_sources` / `limitations` reporting, and returns a multi-source comparison bundle.
  - Uses deterministic extractive grounding by default; optional Gemini synthesis (`gemini-4-hydrogen`) runs only server-side when `GEMINI_API_KEY` is configured and `includeAiSynthesis: true`.
- `POST /api/v1/knowledge/compare` *(Public / Optional Auth)*
  - Compares retrieved excerpts across selected books/pharmacopoeias side-by-side (`comparable`, `sources`, `sharedConcepts`, `differencesDetected`, `limitationNotice`) while enforcing document access control.
