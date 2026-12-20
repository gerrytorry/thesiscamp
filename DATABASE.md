# Rancangan database dan keamanan
Ini spesifikasi konseptual. Codex harus menghasilkan SQL migrations yang dapat dijalankan pada proyek Supabase baru setelah memeriksa dokumentasi terkini. Tidak ada akses ke proyek aktif atau kredensial saat ini.

## Tabel
| Tabel | Kolom inti |
|---|---|
| profiles | id (FK auth.users.id), display_name, role (admin/student), active, created_at |
| programs | id, name, starts_on (date), duration_days=10, timezone, closed_at |
| enrollments | id, program_id, student_id, approved_title, research_summary |
| title_proposals | id, enrollment_id, proposed_title, rationale, status, created_at |
| tasks | id, program_id, title, description, day_start, day_due, sort_order, active |
| task_assignments | id, task_id, enrollment_id, status, due_at, approved_at, updated_at |
| submissions | id, assignment_id, submitted_by, version_no, url, note, submitted_at |
| reviews | id, submission_id, reviewer_id, decision, note, created_at |
| guidance | id, enrollment_id, requested_at, preferred_time, scheduled_at, topic, notes, status |
| documents | id, enrollment_id, title, category, url, created_at |
| modules | id, program_id, title, description, url nullable, visible_to_students, sort_order, active |
| announcements | id, program_id, recipient_enrollment_id nullable, title, body, published_at |
| sempro_sessions | id, enrollment_id, scheduled_at, status, examiner_notes |
| sempro_scores | id, session_id, six aspect scores, feedback, published_at |
| notifications | id, recipient_id, type, subject, entity_id, created_at, read_at |
| audit_log | id, actor_id, entity_type, entity_id, action, metadata, created_at |

Use UUID primary keys, FK, constraints, indexes for ownership/assignment/status. Unique assignment per enrollment/task; unique version number per assignment; sempro score one row per session. Server-generated timestamps. Validate type/length/allowed enum/domain values and score ranges; effective deadlines default to the local end of day in Asia/Jakarta.

## Access control
Enable RLS on every app table. No anonymous access. Admin may read/mutate program data. Student reads only active own profile/enrollment, own assignments/submissions/reviews/guidance/documents/notifications, published own sempro score, visible active module content, and relevant announcements. Shared templates/program metadata read-only for enrolled active users. Never allow student to set role, active flag, approved_title, task due, reviewer_id, review decision, approval status or semester score. User profile name edits only via restricted path, if provided.
Use secure helper functions for admin/ownership checks with controlled search_path and tightly scoped grants, avoiding recursive RLS. Role stored in protected server-managed profile, not self-editable auth metadata. Test RLS using each actual authenticated identity; admin setup in SQL editor/dashboard only.
Student writes should be limited to request/submit functions explicitly validating current authenticated ownership and allowed transition; database must reject crafted requests. Revoke direct writes if RPC is the intended path. Do not rely on frontend hidden buttons. No anonymous or cross-account reads including via views or RPC.

## Transactions
- submit_assignment(assignment_id, url, note): checks own assignment, allowed state, HTTPS validation, writes a new immutable version, switches state to menunggu_review, generates notification and audit event atomically. Prevent duplicate/repeated clicks.
- review_assignment(submission_id, decision, note): admin only, validates latest submission and state, inserts immutable review, changes assignment status, generates notification, audit. Revision requires nonempty note; ACC sets approved_at.
- reopen_assignment(assignment_id, reason): admin only, reason required, clears ACC and logs activity.
- approve_title(title_proposal_id): admin only, validates owned program; updates approved_title and closes other pending proposals. Student requests title change instead of directly altering approval.
- mark_notification_read: own notifications only.
- publish_sempro_score(session_id): admin only, requires all 6 scores in range, computes weighted result consistently and publishes. Draft examiner notes protected.
- Guidance requests and scheduling: own requests submitted by student; notes from admin; enforce ownership.
Atomic where relevant, consistent timestamps and concurrency protection (row locks/optimistic checks); handle stale reviews.

## Setup
1. Create dedicated Supabase project and run schema migration + policy migration + validated template initialization.
2. Disable public signups/configure auth according to official documentation.
3. Create three users manually with emails supplied by owner; insert role/profile and enrollments using verified auth UUIDs through trusted admin.
4. Seed only task templates and neutral module metadata. Set dates and URLs via admin setup. Never embed credentials or participant personal details in public repo.
5. Test direct unauthorized requests before deployment.
6. Use public key on static hosting; service-role key never in frontend, source control, ZIP, or screenshots.
