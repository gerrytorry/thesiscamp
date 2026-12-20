begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create domain public.short_text as text check (length(value) between 1 and 300);
create domain public.long_text as text check (length(value) <= 10000);
create domain public.https_url as text check (value ~ '^https://[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]+)?([/?#][^[:space:]]*)?$' and length(value) <= 2000);

create table public.profiles (
  id uuid primary key references auth.users(id), display_name public.short_text not null,
  role text not null check (role in ('admin','student')), active boolean not null default true,
  created_at timestamptz not null default now()
);
-- MVP deliberately supports one cohort. This makes program-wide setup unambiguous.
create table public.programs (
  id uuid primary key default gen_random_uuid(), singleton boolean not null default true unique check(singleton),
  name public.short_text not null default 'ThesisCamp', starts_on date,
  duration_days integer not null default 10 check(duration_days=10),
  timezone text not null default 'Asia/Jakarta' check(timezone='Asia/Jakarta'), closed_at timestamptz
);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(), program_id uuid not null references public.programs,
  student_id uuid not null references public.profiles, approved_title public.short_text,
  research_summary public.long_text not null default '', unique(program_id,student_id)
);
create table public.title_proposals (
  id uuid primary key default gen_random_uuid(), enrollment_id uuid not null references public.enrollments,
  proposed_title public.short_text not null, rationale public.long_text not null check(length(trim(rationale))>0),
  status text not null default 'pending' check(status in ('pending','approved','revision','superseded')),
  review_note public.long_text, created_at timestamptz not null default now()
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(), program_id uuid not null references public.programs,
  title public.short_text not null, description public.long_text not null default '',
  day_start integer not null check(day_start between 1 and 10),
  day_due integer not null check(day_due between day_start and 10), sort_order integer not null default 0,
  active boolean not null default true
);
create table public.task_assignments (
  id uuid primary key default gen_random_uuid(), task_id uuid not null references public.tasks,
  enrollment_id uuid not null references public.enrollments,
  status text not null default 'belum_dikerjakan' check(status in ('belum_dikerjakan','sedang_dikerjakan','menunggu_review','perlu_revisi','disetujui')),
  due_at timestamptz, approved_at timestamptz, updated_at timestamptz not null default now(),
  draft_url public.https_url, draft_note public.long_text not null default '',
  unique(task_id,enrollment_id), check((status='disetujui')=(approved_at is not null))
);
create table public.submissions (
  id uuid primary key default gen_random_uuid(), assignment_id uuid not null references public.task_assignments,
  submitted_by uuid not null references public.profiles, version_no integer not null check(version_no>0),
  url public.https_url not null, note public.long_text not null check(length(trim(note))>0),
  submitted_at timestamptz not null default now(), unique(assignment_id,version_no)
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(), submission_id uuid not null references public.submissions,
  reviewer_id uuid not null references public.profiles,
  decision text not null check(decision in ('perlu_revisi','disetujui')), note public.long_text not null default '',
  created_at timestamptz not null default now(), unique(submission_id),
  check(decision <> 'perlu_revisi' or length(trim(note))>0)
);
create table public.guidance (
  id uuid primary key default gen_random_uuid(), enrollment_id uuid not null references public.enrollments,
  requested_at timestamptz not null default now(), preferred_time timestamptz not null,
  scheduled_at timestamptz, topic public.short_text not null, notes public.long_text not null default '',
  status text not null default 'requested' check(status in ('requested','scheduled','completed','cancelled')),
  check(status not in ('scheduled','completed') or scheduled_at is not null)
);
create table public.documents (
  id uuid primary key default gen_random_uuid(), enrollment_id uuid not null references public.enrollments,
  title public.short_text not null, category public.short_text not null,
  url public.https_url not null, created_at timestamptz not null default now()
);
create table public.modules (
  id uuid primary key default gen_random_uuid(), program_id uuid not null references public.programs,
  title public.short_text not null, description public.long_text not null default '', url public.https_url,
  visible_to_students boolean not null default true, sort_order integer not null default 0, active boolean not null default true
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(), program_id uuid not null references public.programs,
  recipient_enrollment_id uuid references public.enrollments, title public.short_text not null,
  body public.long_text not null check(length(trim(body))>0), published_at timestamptz not null default now()
);
-- Private examiner notes live in a separate table to prevent column leaks via REST.
create table public.sempro_sessions (
  id uuid primary key default gen_random_uuid(), enrollment_id uuid not null unique references public.enrollments,
  scheduled_at timestamptz not null, status text not null default 'scheduled' check(status in ('scheduled','completed'))
);
create table public.sempro_notes (
  id uuid primary key references public.sempro_sessions(id), examiner_notes public.long_text not null default ''
);
create table public.sempro_scores (
  id uuid primary key default gen_random_uuid(), session_id uuid not null unique references public.sempro_sessions,
  scores numeric[] not null check(array_length(scores,1)=6 and array_ndims(scores)=1 and array_lower(scores,1)=1 and array_position(scores,null) is null and 0 <= all(scores) and 100 >= all(scores)),
  total numeric(4,1) not null check(total between 0 and 100),
  feedback public.long_text not null default '', published_at timestamptz,
  check(total=round((scores[1]*15+scores[2]*15+scores[3]*20+scores[4]*25+scores[5]*15+scores[6]*10)/100,1))
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), recipient_id uuid not null references public.profiles,
  type text not null default 'activity', subject public.short_text not null, entity_id uuid,
  created_at timestamptz not null default now(), read_at timestamptz
);
create table public.audit_log (
  id uuid primary key default gen_random_uuid(), actor_id uuid not null references public.profiles,
  entity_type text not null, entity_id uuid, action text not null,
  metadata jsonb not null default '{}', created_at timestamptz not null default now()
);

create index on public.enrollments(student_id);
create index on public.title_proposals(enrollment_id,status);
create index on public.task_assignments(enrollment_id,status);
create index on public.submissions(assignment_id,version_no desc);
create index on public.guidance(enrollment_id);
create index on public.documents(enrollment_id);
create index on public.notifications(recipient_id,read_at);
create index on public.audit_log(created_at desc);
create index on public.announcements(recipient_enrollment_id);

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and active)
$$;
create function private.is_active() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and active)
$$;
create function private.owns(eid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_active() and exists(select 1 from public.enrollments where id=eid and student_id=auth.uid())
$$;
create function private.enrolled(pid uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_active() and exists(select 1 from public.enrollments where program_id=pid and student_id=auth.uid())
$$;
revoke all on all functions in schema private from public,anon;
grant execute on function private.is_admin(),private.is_active(),private.owns(uuid),private.enrolled(uuid) to authenticated;

do $$ declare t text; begin
  foreach t in array array['profiles','programs','enrollments','title_proposals','tasks','task_assignments','submissions','reviews','guidance','documents','modules','announcements','sempro_sessions','sempro_notes','sempro_scores','notifications','audit_log'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon,authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy admin_read on public.%I for select to authenticated using (private.is_admin())',t);
  end loop;
end $$;
create policy own_profile on public.profiles for select to authenticated using(id=auth.uid() and active);
create policy enrolled_program on public.programs for select to authenticated using(private.enrolled(id));
create policy own_enrollment on public.enrollments for select to authenticated using(private.owns(id));
create policy own_title on public.title_proposals for select to authenticated using(private.owns(enrollment_id));
create policy enrolled_tasks on public.tasks for select to authenticated using(private.enrolled(program_id));
create policy own_assignment on public.task_assignments for select to authenticated using(private.owns(enrollment_id));
create policy own_submission on public.submissions for select to authenticated using(exists(select 1 from public.task_assignments a where a.id=assignment_id and private.owns(a.enrollment_id)));
create policy own_review on public.reviews for select to authenticated using(exists(select 1 from public.submissions s join public.task_assignments a on a.id=s.assignment_id where s.id=submission_id and private.owns(a.enrollment_id)));
create policy own_guidance on public.guidance for select to authenticated using(private.owns(enrollment_id));
create policy own_document on public.documents for select to authenticated using(private.owns(enrollment_id));
create policy visible_module on public.modules for select to authenticated using(private.enrolled(program_id) and active and visible_to_students and url is not null);
create policy relevant_announcement on public.announcements for select to authenticated using(private.enrolled(program_id) and (recipient_enrollment_id is null or private.owns(recipient_enrollment_id)));
create policy own_session on public.sempro_sessions for select to authenticated using(private.owns(enrollment_id));
create policy own_published_score on public.sempro_scores for select to authenticated using(published_at is not null and exists(select 1 from public.sempro_sessions s where s.id=session_id and private.owns(s.enrollment_id)));
-- Notifications are personal even for admins.
drop policy admin_read on public.notifications;
create policy own_notification on public.notifications for select to authenticated using(recipient_id=auth.uid() and private.is_active());

create function public.server_now() returns timestamptz language sql stable set search_path='' as $$ select now() $$;
revoke all on function public.server_now() from public,anon;
grant execute on function public.server_now() to authenticated;
commit;
