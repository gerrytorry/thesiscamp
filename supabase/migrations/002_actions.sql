begin;
create function private.notify(recipient uuid, subject text, entity uuid default null) returns void
language sql security definer set search_path='' as $$
  insert into public.notifications(recipient_id,subject,entity_id) values(recipient,subject,entity)
$$;
create function private.notify_admins(subject text, entity uuid default null) returns void
language sql security definer set search_path='' as $$
  insert into public.notifications(recipient_id,subject,entity_id) select id,subject,entity from public.profiles where role='admin' and active
$$;
create function private.assert_owner(eid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  if not (private.is_admin() or private.owns(eid)) then raise exception 'Akses ditolak'; end if;
end $$;

-- One audited command gateway. No dynamic SQL or client-controlled field names.
-- All direct writes are revoked; security-definer commands validate role and ownership.
create function public.app_action(p_action text, p_data jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid(); isadmin boolean := private.is_admin();
  eid uuid; rid uuid; pid uuid; recipient uuid; sid uuid;
  a public.task_assignments%rowtype; s public.submissions%rowtype; t public.title_proposals%rowtype;
  item jsonb; version integer; v_scores numeric[]; result numeric; start_date date;
begin
  if not private.is_active() then raise exception 'Sesi tidak aktif'; end if;
  select id,starts_on into pid,start_date from public.programs;
  if pid is null then raise exception 'Program belum disiapkan'; end if;
  if exists(select 1 from public.programs where id=pid and closed_at is not null) and p_action not in ('notification','settings','access') then
    raise exception 'Program sudah ditutup';
  end if;
  rid := nullif(p_data->>'id','')::uuid;
  eid := nullif(p_data->>'enrollment_id','')::uuid;
  if p_action in ('review','reopen','approve_title','revise_title','schedule','module','announcement','session','score','publish_score','settings','task','due','access') and not isadmin then
    raise exception 'Khusus admin';
  end if;
  if p_action in ('draft','submit','reopen') then
    select * into a from public.task_assignments where id=rid for update;
    if not found then raise exception 'Target tidak ditemukan'; end if;
    perform private.assert_owner(a.enrollment_id);
    if not exists(select 1 from public.tasks where id=a.task_id and active) then raise exception 'Target dinonaktifkan'; end if;
    if p_action='reopen' then
      if a.status <> 'disetujui' or length(trim(coalesce(p_data->>'reason','')))=0 then raise exception 'ACC dan alasan diperlukan'; end if;
      update public.task_assignments set status='perlu_revisi',approved_at=null,updated_at=now() where id=rid;
      select student_id into recipient from public.enrollments where id=a.enrollment_id;
      perform private.notify(recipient,'Target dibuka ulang: ' || left(p_data->>'reason',200),rid);
    else
      if isadmin or a.status not in ('belum_dikerjakan','sedang_dikerjakan','perlu_revisi') then raise exception 'Status tidak mengizinkan perubahan'; end if;
      if p_action='draft' then
        update public.task_assignments set draft_url=nullif(p_data->>'url','')::public.https_url,draft_note=coalesce(p_data->>'note',''),
          status=case when a.status='perlu_revisi' then 'perlu_revisi' else 'sedang_dikerjakan' end,updated_at=now() where id=rid;
      else
        if length(trim(coalesce(p_data->>'note','')))=0 or nullif(p_data->>'url','') is null then raise exception 'Tautan dan keterangan wajib diisi'; end if;
        select coalesce(max(version_no),0)+1 into version from public.submissions where assignment_id=rid;
        insert into public.submissions(assignment_id,submitted_by,version_no,url,note) values(rid,uid,version,(p_data->>'url')::public.https_url,p_data->>'note');
        update public.task_assignments set status='menunggu_review',draft_url=null,draft_note='',updated_at=now() where id=rid;
        perform private.notify_admins('Pengumpulan baru menunggu review',rid);
      end if;
    end if;
  elsif p_action='review' then
    select * into s from public.submissions where id=rid;
    if not found then raise exception 'Pengumpulan tidak ditemukan'; end if;
    select * into a from public.task_assignments where id=s.assignment_id for update;
    if a.status <> 'menunggu_review' or exists(select 1 from public.submissions where assignment_id=a.id and version_no>s.version_no) then
      raise exception 'Konflik: muat ulang versi terbaru';
    end if;
    insert into public.reviews(submission_id,reviewer_id,decision,note) values(rid,uid,p_data->>'decision',coalesce(p_data->>'note',''));
    update public.task_assignments set status=p_data->>'decision',approved_at=case when p_data->>'decision'='disetujui' then now() else null end,updated_at=now() where id=a.id;
    select student_id into recipient from public.enrollments where id=a.enrollment_id;
    perform private.notify(recipient,'Review: ' || (p_data->>'decision'),a.id);
  elsif p_action='title' then
    perform private.assert_owner(eid);
    if isadmin or jsonb_typeof(p_data->'titles')<>'array' or jsonb_array_length(p_data->'titles')<>3 or p_data->'titles' is null then raise exception 'Ajukan tiga alternatif judul'; end if;
    -- Enrollment lock serializes simultaneous title batches and approvals.
    perform 1 from public.enrollments where id=eid for update;
    update public.title_proposals set status='superseded' where enrollment_id=eid and status='pending';
    for item in select * from jsonb_array_elements(p_data->'titles') loop
      insert into public.title_proposals(enrollment_id,proposed_title,rationale) values(eid,trim(item->>'title'),trim(item->>'rationale'));
    end loop;
    perform private.notify_admins('Tiga alternatif judul baru',eid);
  elsif p_action in ('approve_title','revise_title') then
    select * into t from public.title_proposals where id=rid;
    if not found then raise exception 'Judul tidak ditemukan'; end if;
    perform 1 from public.enrollments where id=t.enrollment_id for update;
    select * into t from public.title_proposals where id=rid for update;
    if t.status <> 'pending' then raise exception 'Judul sudah ditinjau'; end if;
    if p_action='approve_title' then
      update public.enrollments set approved_title=t.proposed_title where id=t.enrollment_id;
      update public.title_proposals set status=case when id=rid then 'approved' else 'superseded' end where enrollment_id=t.enrollment_id and status='pending';
    else
      if length(trim(coalesce(p_data->>'note','')))=0 then raise exception 'Catatan revisi wajib diisi'; end if;
      update public.title_proposals set status='revision',review_note=p_data->>'note' where id=rid;
    end if;
    select student_id into recipient from public.enrollments where id=t.enrollment_id;
    perform private.notify(recipient,case when p_action='approve_title' then 'Judul disetujui' else 'Judul perlu revisi' end,rid);
  elsif p_action='research' then
    perform private.assert_owner(eid);
    update public.enrollments set research_summary=p_data->>'summary' where id=eid;
  elsif p_action='guidance' then
    perform private.assert_owner(eid);
    insert into public.guidance(enrollment_id,preferred_time,topic) values(eid,(p_data->>'preferred_time')::timestamptz,trim(p_data->>'topic'));
    perform private.notify_admins('Permintaan bimbingan baru',eid);
  elsif p_action='schedule' then
    update public.guidance set scheduled_at=nullif(p_data->>'scheduled_at','')::timestamptz,notes=p_data->>'notes',status=p_data->>'status' where id=rid returning enrollment_id into eid;
    if not found then raise exception 'Bimbingan tidak ditemukan'; end if;
    select student_id into recipient from public.enrollments where id=eid;
    perform private.notify(recipient,'Bimbingan diperbarui',rid);
  elsif p_action='document' then
    if rid is null then
      perform private.assert_owner(eid);
      insert into public.documents(enrollment_id,title,category,url) values(eid,trim(p_data->>'title'),trim(p_data->>'category'),(p_data->>'url')::public.https_url);
    else
      select enrollment_id into eid from public.documents where id=rid for update;
      if not found then raise exception 'Dokumen tidak ditemukan'; end if;
      perform private.assert_owner(eid);
      update public.documents set title=trim(p_data->>'title'),category=trim(p_data->>'category'),url=(p_data->>'url')::public.https_url where id=rid;
    end if;
  elsif p_action='module' then
    update public.modules set title=trim(p_data->>'title'),description=coalesce(p_data->>'description',''),url=nullif(p_data->>'url','')::public.https_url,
      visible_to_students=(p_data->>'visible_to_students')::boolean, active=(p_data->>'active')::boolean where id=rid;
    if not found then raise exception 'Modul tidak ditemukan'; end if;
  elsif p_action='announcement' then
    eid := nullif(p_data->>'recipient_enrollment_id','')::uuid;
    if eid is not null and not exists(select 1 from public.enrollments where id=eid and program_id=pid) then raise exception 'Penerima tidak valid'; end if;
    insert into public.announcements(program_id,recipient_enrollment_id,title,body) values(pid,eid,trim(p_data->>'title'),p_data->>'body');
    insert into public.notifications(recipient_id,subject) select student_id,'Pengumuman: '||left(p_data->>'title',200) from public.enrollments where program_id=pid and (eid is null or id=eid);
  elsif p_action='session' then
    perform private.assert_owner(eid);
    insert into public.sempro_sessions(enrollment_id,scheduled_at) values(eid,(p_data->>'scheduled_at')::timestamptz)
      on conflict(enrollment_id) do update set scheduled_at=excluded.scheduled_at returning id into sid;
    insert into public.sempro_notes(id,examiner_notes) values(sid,coalesce(p_data->>'examiner_notes',''))
      on conflict(id) do update set examiner_notes=excluded.examiner_notes;
  elsif p_action in ('score','publish_score') then
    sid := (p_data->>'session_id')::uuid;
    perform 1 from public.sempro_sessions where id=sid for update;
    if not found then raise exception 'Jadwal sempro tidak ditemukan'; end if;
    if exists(select 1 from public.sempro_scores where session_id=sid and published_at is not null) then raise exception 'Nilai telah dipublikasikan dan dikunci'; end if;
    if p_action='score' then
      select array_agg(value::numeric order by ordinality) into v_scores from jsonb_array_elements_text(p_data->'scores') with ordinality;
      result := round((v_scores[1]*15+v_scores[2]*15+v_scores[3]*20+v_scores[4]*25+v_scores[5]*15+v_scores[6]*10)/100,1);
      insert into public.sempro_scores(session_id,scores,total,feedback) values(sid,v_scores,result,coalesce(p_data->>'feedback',''))
        on conflict(session_id) do update set scores=excluded.scores,total=excluded.total,feedback=excluded.feedback;
    else
      update public.sempro_scores set published_at=now() where session_id=sid;
      if not found then raise exception 'Simpan draft lengkap sebelum publikasi'; end if;
      select e.student_id into recipient from public.sempro_sessions ss join public.enrollments e on e.id=ss.enrollment_id where ss.id=sid;
      perform private.notify(recipient,'Nilai sempro dipublikasikan',sid);
    end if;
  elsif p_action='notification' then
    update public.notifications set read_at=coalesce(read_at,now()) where id=rid and recipient_id=uid;
    if not found then raise exception 'Akses ditolak'; end if;
  elsif p_action='settings' then
    update public.programs set name=trim(p_data->>'name'),starts_on=nullif(p_data->>'starts_on','')::date,
      closed_at=case when (p_data->>'closed')::boolean then coalesce(closed_at,now()) else null end where id=pid;
    if start_date is distinct from nullif(p_data->>'starts_on','')::date then
      update public.task_assignments ta set due_at=((nullif(p_data->>'starts_on','')::date + (task_row.day_due-1)) + time '23:59:59') at time zone 'Asia/Jakarta',updated_at=now()
        from public.tasks task_row where task_row.id=ta.task_id and task_row.program_id=pid;
    end if;
  elsif p_action='task' then
    if rid is null then
      insert into public.tasks(program_id,title,description,day_start,day_due,active,sort_order)
        values(pid,trim(p_data->>'title'),p_data->>'description',(p_data->>'day_start')::int,(p_data->>'day_due')::int,(p_data->>'active')::boolean,(select coalesce(max(sort_order),0)+1 from public.tasks)) returning id into rid;
      insert into public.task_assignments(task_id,enrollment_id) select rid,id from public.enrollments where program_id=pid;
    else
      update public.tasks set title=trim(p_data->>'title'),description=p_data->>'description',day_start=(p_data->>'day_start')::int,day_due=(p_data->>'day_due')::int,active=(p_data->>'active')::boolean where id=rid;
      if not found then raise exception 'Target tidak ditemukan'; end if;
    end if;
    update public.task_assignments ta set due_at=((start_date+(task_row.day_due-1))+time '23:59:59') at time zone 'Asia/Jakarta',updated_at=now() from public.tasks task_row where task_row.id=rid and ta.task_id=task_row.id;
  elsif p_action='due' then
    update public.task_assignments set due_at=(p_data->>'due_at')::timestamptz,updated_at=now() where id=rid;
    if not found then raise exception 'Target tidak ditemukan'; end if;
  elsif p_action='access' then
    if rid=uid then raise exception 'Tidak dapat menonaktifkan akun sendiri'; end if;
    update public.profiles set active=(p_data->>'active')::boolean where id=rid and role='student';
    if not found then raise exception 'Akun mahasiswa tidak ditemukan'; end if;
  else raise exception 'Aksi tidak dikenali';
  end if;
  insert into public.audit_log(actor_id,entity_type,entity_id,action,metadata)
    values(uid,p_action,coalesce(rid,eid,sid),p_action,case when p_action='reopen' then jsonb_build_object('reason',(p_data->>'reason')::public.long_text) else '{}'::jsonb end);
end $$;
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_admin(),private.is_active(),private.owns(uuid),private.enrolled(uuid) to authenticated;
revoke all on function public.app_action(text,jsonb) from public,anon;
grant execute on function public.app_action(text,jsonb) to authenticated;
commit;
