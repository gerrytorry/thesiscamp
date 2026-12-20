-- Jalankan hanya di SQL Editor proyek TEST yang benar setelah membuat tiga Auth users.
-- Ganti ketiga UUID dan nama di bawah. Tidak memerlukan password atau service-role key.
-- Jangan simpan salinan yang telah diisi data pribadi di repository publik.
begin;
do $$
declare
  admin_id uuid := '00000000-0000-0000-0000-000000000000';
  student_a uuid := '00000000-0000-0000-0000-000000000000';
  student_b uuid := '00000000-0000-0000-0000-000000000000';
begin
  if admin_id=student_a or admin_id=student_b or student_a=student_b then
    raise exception 'Ganti ketiga UUID placeholder dengan Auth UUID yang berbeda';
  end if;
  if (select count(*) from auth.users where id in (admin_id,student_a,student_b))<>3 then
    raise exception 'Ketiga akun Auth harus dibuat dahulu';
  end if;
  insert into public.profiles(id,display_name,role) values
    (admin_id,'Nama pembimbing','admin'),(student_a,'Nama mahasiswa A','student'),(student_b,'Nama mahasiswa B','student');
  insert into public.enrollments(program_id,student_id) select id,student_a from public.programs;
  insert into public.enrollments(program_id,student_id) select id,student_b from public.programs;
  insert into public.task_assignments(task_id,enrollment_id,due_at)
  select t.id,e.id,((p.starts_on+(t.day_due-1))+time '23:59:59') at time zone 'Asia/Jakarta'
  from public.tasks t join public.enrollments e on e.program_id=t.program_id join public.programs p on p.id=t.program_id;
end $$;
commit;
