# PharmaLab D1 Database Schema & Migration Guide

## Design Rules

1. **No Blobs in D1**: Binary PDFs, textbooks, 3D GLB/GLTF files, and images are **never** stored in D1. D1 stores normalized relational metadata and Cloudflare R2 object keys (`r2_object_key`).
2. **Identity Grounding**: `users.id` stores the verified Firebase Authentication UID (`sub`).
3. **Referential Integrity**: Foreign keys are enforced (`PRAGMA foreign_keys = ON`) with `ON DELETE CASCADE` or `ON DELETE SET NULL` where appropriate, paired with targeted indexes.

## Tables (`migrations/0001_initial_schema.sql`)

| Table | Purpose | Key Indexes |
| --- | --- | --- |
| `schema_versions` | Internal schema milestone metadata complementing `d1_migrations` | Primary key `version` |
| `users` | Verified user profiles, RBAC roles (`student`, `contributor`, `reviewer`, `administrator`), account status | `idx_users_email`, `idx_users_role_status` |
| `academic_resources` | Catalog records for textbooks, monographs, 3D models, experiments, datasets, with optional `r2_object_key` pointer | `slug` (UNIQUE), `idx_resources_department_type`, `idx_resources_access_status`, `idx_resources_created_by`, `idx_resources_updated_at` |
| `resource_metadata` | Bibliographic & academic metadata (authors, publisher, edition, ISBN/DOI, keywords, syllabus tags) linked 1:1 to `academic_resources` | `resource_id` (UNIQUE FK), `idx_resource_metadata_isbn` |
| `resource_source_records` | Provenance, licensing, source URLs, and verification status linked N:1 to `academic_resources` | `idx_source_records_resource_id`, `idx_source_records_verified` |
| `personal_library_references` | User-owned bookmarks, notes, local ref keys, and private R2 object pointers (`user_id` FK -> `users.id`) | `idx_personal_lib_user_id`, `idx_personal_lib_resource_id` |
| `shared_library_references` | Curated departmental & syllabus reading collections referencing `academic_resources` | `idx_shared_lib_dept_active`, `idx_shared_lib_resource_id` |
| `import_jobs` | Asynchronous resource ingestion job tracking (`queued`, `validating`, `processing`, `completed`, `failed`, `cancelled`) | `idx_import_jobs_user_status` |
| `audit_records` | Append-only governance & security audit log (`actor_user_id`, `action`, `target_type`, `target_id`, `outcome`) | `idx_audit_actor_created`, `idx_audit_action_created` |

## Tables (`migrations/0002_document_ingestion_engine.sql` — B2 Ingestion Engine)

| Table | Purpose | Key Indexes |
| --- | --- | --- |
| `academic_documents` | Metadata, attribution, verification status, private `r2_object_key` pointer, page/search counts, and scanned PDF / processing status | `idx_acad_docs_owner`, `idx_acad_docs_type_dept`, `idx_acad_docs_access_status`, `idx_acad_docs_subject` |
| `document_processing_jobs` | Pipeline stage progress (`upload -> validate -> extract -> structure -> index -> review -> complete`), counts, and warnings | `idx_doc_jobs_document` |
| `document_chapters` | Hierarchical TOC / detected chapters with exact `start_page` / `end_page` and origin (`pdf_outline` vs `heading_heuristic`) | `idx_doc_chapters_doc_order` |
| `document_pages` | Page-by-page extracted text, char/paragraph counts, `has_extractable_text`, and `is_scanned_suspect` flags | `idx_doc_pages_doc_page` |
| `document_sections` | Structured headings, paragraphs, tabular `structured_json`, and figure captions marked strictly with `verification_status` | `idx_doc_sections_doc_page`, `idx_doc_sections_chapter` |
| `document_figures` | Embedded PDF `/Image` XObject dimensions, filter, caption text, optional R2 JPEG key, and honest extraction notes | `idx_doc_figures_doc_page` |
| `document_topic_mappings` | `Book -> Chapter -> Section -> Topic -> Page` links mapped to PCI B.Pharm syllabus topics (`auto_keyword_match` vs `manual`) | `idx_doc_topic_map_doc`, `idx_doc_topic_map_syllabus` |

## Migration Commands

1. Create local/dev D1 database:
   ```bash
   npx wrangler d1 create pharmlab-db-dev
   ```
   Copy the returned `database_id` into `worker/wrangler.toml`.

2. Apply migrations locally (for `wrangler dev`):
   ```bash
   npm run d1:migrate:local
   ```

3. Apply migrations to production D1:
   ```bash
   npm run d1:migrate:prod:remote
   ```
