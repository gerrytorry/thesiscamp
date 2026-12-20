import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('Migrasi, RLS tiga identitas, transaksi, publikasi, audit (PostgreSQL lokal)', async t => {
  const db = new PGlite();
  const ids = ['10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003'];
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
  for (const name of ['001_schema.sql', '002_actions.sql', '003_templates.sql']) await db.exec(await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), 'utf8'));
  await db.query('insert into auth.users values($1),($2),($3)', ids);
  await db.query("insert into profiles(id,display_name,role) values($1,'Admin test','admin'),($2,'Student A test','student'),($3,'Student B test','student')", ids);
  await db.query('insert into enrollments(program_id,student_id) select id,$1::uuid from programs union all select id,$2::uuid from programs', ids.slice(1));
  await db.exec('insert into task_assignments(task_id,enrollment_id) select t.id,e.id from tasks t join enrollments e on e.program_id=t.program_id');
  const students = (await db.query('select * from enrollments order by student_id')).rows;
  const a = (await db.query('select * from task_assignments where enrollment_id=$1 order by id', [students[0].id])).rows[0];
  const b = (await db.query('select * from task_assignments where enrollment_id=$1 order by id', [students[1].id])).rows[0];
  const session = async index => {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [ids[index]]);
    await db.exec('set role authenticated');
  };
  const action = (name, p) => db.query('select app_action($1,$2::jsonb)', [name, JSON.stringify(p)]);
  const scalar = async sql => Object.values((await db.query(sql)).rows[0])[0];
  await t.test('A02/A03: anon tidak membaca data atau mengeksekusi RPC', async () => {
    await db.exec('set role anon');
    await assert.rejects(db.query('select * from profiles'), /permission denied/);
    await assert.rejects(action('settings', {}), /permission denied/);
  });
  await t.test('A04/A05/A06: student hanya data sendiri, tidak dapat direct write', async () => {
    await session(1);
    assert.equal(await scalar('select count(*)::int from profiles'), 1);
    assert.equal(await scalar('select count(*)::int from enrollments'), 1);
    assert.equal(await scalar('select count(*)::int from task_assignments'), 13);
    assert.equal(await scalar('select count(*)::int from modules'), 0);
    for (const sql of ["update profiles set role='admin'", "update task_assignments set status='disetujui'", 'delete from submissions', 'insert into audit_log(actor_id,entity_type,action) values(auth.uid(),\'x\',\'x\')']) await assert.rejects(db.query(sql), /permission denied/);
    await assert.rejects(action('submit', { id: b.id, url: 'https://example.org/doc', note: 'X' }), /Akses ditolak/);
    await assert.rejects(action('review', { id: a.id, decision: 'disetujui' }), /Khusus admin/);
  });
  await t.test('B01: tiga judul, ACC admin, immutable approved_title', async () => {
    await session(1);
    await assert.rejects(action('title', { enrollment_id: students[0].id, titles: [{ title: 'X', rationale: 'Y' }] }), /tiga/);
    await action('title', { enrollment_id: students[0].id, titles: [1, 2, 3].map(i => ({ title: `Judul ${i}`, rationale: 'Masalah nyata' })) });
    const title = (await db.query('select * from title_proposals limit 1')).rows[0];
    await session(0); await action('approve_title', { id: title.id });
    await session(1); assert.equal(await scalar('select approved_title from enrollments'), title.proposed_title);
  });
  let firstSubmission;
  await t.test('B02/B03/B07: HTTPS, submit sekali dan versi terkunci', async () => {
    await session(1);
    for (const url of ['http://example.org', 'javascript:alert(1)', 'https://user:pass@example.org', '']) await assert.rejects(action('submit', { id: a.id, url, note: 'Keterangan' }));
    await assert.rejects(action('submit', { id: a.id, url: 'https://example.org', note: ' ' }));
    await action('draft', { id: a.id, url: '', note: 'Draf awal' });
    await action('submit', { id: a.id, url: 'https://example.org/proposal', note: '<script>test</script>' });
    await assert.rejects(action('submit', { id: a.id, url: 'https://example.org/proposal', note: 'Klik kedua' }), /Status/);
    firstSubmission = (await db.query('select * from submissions')).rows[0];
    assert.equal(firstSubmission.version_no, 1);
  });
  await t.test('B04/B05/B06/B07: revisi, submit ulang, stale review, ACC, reopen dengan audit', async () => {
    await session(0);
    await assert.rejects(action('review', { id: firstSubmission.id, decision: 'perlu_revisi', note: '' }));
    await action('review', { id: firstSubmission.id, decision: 'perlu_revisi', note: 'Perbaiki rumusan masalah' });
    await session(1); await action('submit', { id: a.id, url: 'https://example.org/v2', note: 'Perbaikan rumusan masalah' });
    const latest = (await db.query('select * from submissions order by version_no desc')).rows[0];
    await session(0);
    await assert.rejects(action('review', { id: firstSubmission.id, decision: 'disetujui', note: '' }), /Konflik/);
    await action('review', { id: latest.id, decision: 'disetujui', note: 'Baik' });
    assert.equal(await scalar(`select count(*)::int from task_assignments where status='disetujui'`), 1);
    await assert.rejects(action('reopen', { id: a.id, reason: '' }));
    await action('reopen', { id: a.id, reason: 'Butuh klarifikasi' });
    assert.equal(await scalar(`select count(*)::int from task_assignments where status='disetujui'`), 0);
    assert.equal(await scalar("select metadata->>'reason' from audit_log where action='reopen'"), 'Butuh klarifikasi');
  });
  await t.test('C01: tanggal dan tenggat WIB, C03: bimbingan', async () => {
    await session(0); await action('settings', { name: 'Program test', starts_on: '2026-01-01', closed: false });
    assert.equal(await scalar("select count(*)::int from task_assignments where due_at is null"), 0);
    assert.equal(await scalar("select to_char(min(due_at) at time zone 'Asia/Jakarta','YYYY-MM-DD HH24:MI:SS') from task_assignments"), '2026-01-01 23:59:59');
    await session(1); await action('guidance', { enrollment_id: students[0].id, preferred_time: '2026-01-01T13:00:00+07:00', topic: 'Metode' });
    const g = (await db.query('select * from guidance')).rows[0];
    await session(0); await action('schedule', { id: g.id, scheduled_at: '2026-01-01T14:00:00+07:00', status: 'scheduled', notes: 'Bahas sampling' });
    await session(1); assert.equal(await scalar('select notes from guidance'), 'Bahas sampling');
    await session(2); assert.equal(await scalar('select count(*)::int from guidance'), 0);
  });
  await t.test('C04/C05: pengumuman individu dan modul privat', async () => {
    await session(0); await action('announcement', { recipient_enrollment_id: students[0].id, title: 'Pribadi', body: 'Untuk A' });
    const module = (await db.query('select * from modules order by sort_order limit 1')).rows[0];
    await action('module', { ...module, url: 'https://example.org/modul', visible_to_students: true });
    await session(1); assert.equal(await scalar('select count(*)::int from announcements'), 1); assert.equal(await scalar('select count(*)::int from modules'), 1);
    await session(2); assert.equal(await scalar('select count(*)::int from announcements'), 0);
    await session(1);
    await action('document', { enrollment_id: students[0].id, title: 'Naskah test', category: 'Proposal', url: 'https://example.org/v1' });
    const doc = (await db.query('select * from documents')).rows[0];
    await action('document', { id: doc.id, title: 'Naskah test', category: 'Proposal', url: 'https://example.org/v2' });
    assert.equal(await scalar('select url from documents'), 'https://example.org/v2');
    await session(2);
    await assert.rejects(action('document', { id: doc.id, title: 'Bajakan', category: 'Proposal', url: 'https://example.org/no' }), /Akses ditolak/);
  });
  await t.test('A06/D01/D03: draft dan catatan privat, publikasi hanya pemilik', async () => {
    await session(0); await action('session', { enrollment_id: students[0].id, scheduled_at: '2026-01-10T13:00:00+07:00', examiner_notes: 'Pertanyaan rahasia' });
    const s = (await db.query('select * from sempro_sessions')).rows[0];
    for (const scores of [[100], [0, 0, 0, 0, 0, 101], [null, 0, 0, 0, 0, 0]]) await assert.rejects(action('score', { session_id: s.id, scores, feedback: '' }));
    await action('score', { session_id: s.id, scores: [85, 85, 85, 85, 85, 85], feedback: 'Baik' });
    await action('score', { session_id: s.id, scores: Array(6).fill(84.95), feedback: 'Baik' });
    assert.equal(Number(await scalar('select total from sempro_scores')), 85);
    await session(1); assert.equal(await scalar('select count(*)::int from sempro_scores'), 0); assert.equal(await scalar('select count(*)::int from sempro_notes'), 0);
    await assert.rejects(action('publish_score', { session_id: s.id }), /Khusus admin/);
    await session(0); await action('publish_score', { session_id: s.id });
    await session(1); assert.equal(Number(await scalar('select total from sempro_scores')), 85);
    await session(2); assert.equal(await scalar('select count(*)::int from sempro_scores'), 0);
  });
  await t.test('B08: semua 13 target ACC dan task tambahan/penonaktifan tetap utuh', async () => {
    await session(1);
    const targets = (await db.query('select * from task_assignments')).rows;
    for (const target of targets) {
      await session(1);
      await action('submit', { id: target.id, url: 'https://example.org/final', note: 'Versi final' });
      const latest = (await db.query('select * from submissions where assignment_id=$1 order by version_no desc limit 1', [target.id])).rows[0];
      await session(0); await action('review', { id: latest.id, decision: 'disetujui', note: 'Tidak memerlukan revisi tambahan' });
    }
    await session(1);
    assert.equal(await scalar("select count(*)::int from task_assignments where status='disetujui'"), 13);
    await session(0);
    await action('task', { title: 'Target tambahan', description: 'Uji template', day_start: 9, day_due: 10, active: true });
    const task = (await db.query("select * from tasks where title='Target tambahan'")).rows[0];
    assert.equal(await scalar(`select count(*)::int from task_assignments where task_id='${task.id}'`), 2);
    await action('task', { ...task, active: false });
    assert.equal(await scalar('select count(*)::int from tasks where active'), 13);
    await action('due', { id: a.id, due_at: '2026-02-01T17:00:00+07:00' });
    assert.equal(await scalar(`select to_char(due_at at time zone 'Asia/Jakarta','YYYY-MM-DD HH24:MI') from task_assignments where id='${a.id}'`), '2026-02-01 17:00');
    await action('settings', { name: 'Program test', starts_on: '2026-01-01', closed: true });
    await assert.rejects(action('research', { enrollment_id: students[0].id, summary: 'Tutup' }), /ditutup/);
    await action('settings', { name: 'Program test', starts_on: '2026-01-01', closed: false });
  });
  await t.test('Notifikasi privat, akun nonaktif melalui RPC, audit immutable', async () => {
    await session(2); assert.equal(await scalar('select count(*)::int from audit_log'), 0);
    const notifications = (await db.query('select * from notifications')).rows;
    for (const n of notifications) assert.equal(n.recipient_id, ids[2]);
    await assert.rejects(action('access', { id: ids[1], active: false }), /Khusus admin/);
    await session(0); await action('access', { id: ids[2], active: false });
    await assert.rejects(action('access', { id: ids[0], active: false }), /sendiri/);
    await session(2); assert.equal(await scalar('select count(*)::int from profiles'), 0);
    await assert.rejects(action('research', { enrollment_id: students[1].id, summary: 'X' }), /tidak aktif/);
  });
  await db.close();
});
