import { taskTemplates, moduleTemplates } from './templates.js';
import { deadline, httpsUrl, localDate, scoreResult } from './utils.js';
const key = 'thesiscamp-demo-v1';
const id = () => crypto.randomUUID();
function fixture() {
  const starts = localDate();
  const data = {
    profiles: [{
      id: 'admin',
      display_name: 'Pembimbing Demo',
      role: 'admin',
      active: true
    }, {
      id: 'student-a',
      display_name: 'Mahasiswa A',
      role: 'student',
      active: true
    }, {
      id: 'student-b',
      display_name: 'Mahasiswa B',
      role: 'student',
      active: true
    }],
    programs: [{
      id: 'program',
      name: 'ThesisCamp',
      starts_on: starts,
      duration_days: 10,
      timezone: 'Asia/Jakarta',
      closed_at: null
    }],
    enrollments: ['a', 'b'].map(s => ({
      id: `enrollment-${s}`,
      student_id: `student-${s}`,
      program_id: 'program',
      approved_title: '',
      research_summary: ''
    })),
    tasks: taskTemplates.map(([title, day_start, day_due, description], i) => ({
      id: `task-${i}`,
      program_id: 'program',
      title,
      day_start,
      day_due,
      description,
      sort_order: i,
      active: true
    })),
    task_assignments: [],
    title_proposals: [],
    submissions: [],
    reviews: [],
    guidance: [],
    documents: [],
    modules: moduleTemplates.map((title, i) => ({
      id: `module-${i}`,
      program_id: 'program',
      title,
      description: '',
      url: null,
      active: true,
      visible_to_students: i < 4,
      sort_order: i
    })),
    announcements: [],
    sempro_sessions: [],
    sempro_scores: [],
    notifications: [],
    audit_log: []
  };
  for (const e of data.enrollments) {
    for (const t of data.tasks) {
      data.task_assignments.push({
        id: `${e.id}-${t.id}`,
        enrollment_id: e.id,
        task_id: t.id,
        status: 'belum_dikerjakan',
        due_at: deadline(starts, t.day_due),
        draft_url: '',
        draft_note: '',
        approved_at: null
      });
    }
  }
  return data;
}
function read() {
  const saved = localStorage.getItem(key);
  if (saved) {
    return JSON.parse(saved);
  }
  const data = fixture();
  localStorage.setItem(key, JSON.stringify(data));
  return data;
}
export function loadDemo(userId) {
  const d = read();
  if (userId === 'admin') {
    return {
      ...d,
      now: new Date().toISOString()
    };
  }
  const own = new Set(d.enrollments.filter(e => e.student_id === userId).map(e => e.id));
  const assignmentIds = new Set(d.task_assignments.filter(a => own.has(a.enrollment_id)).map(a => a.id));
  const submissionIds = new Set(d.submissions.filter(s => assignmentIds.has(s.assignment_id)).map(s => s.id));
  const sessionIds = new Set(d.sempro_sessions.filter(s => own.has(s.enrollment_id)).map(s => s.id));
  return {
    ...d,
    now: new Date().toISOString(),
    profiles: d.profiles.filter(p => p.id === userId),
    enrollments: d.enrollments.filter(e => own.has(e.id)),
    task_assignments: d.task_assignments.filter(a => assignmentIds.has(a.id)),
    submissions: d.submissions.filter(s => assignmentIds.has(s.assignment_id)),
    reviews: d.reviews.filter(r => submissionIds.has(r.submission_id)),
    title_proposals: d.title_proposals.filter(p => own.has(p.enrollment_id)),
    guidance: d.guidance.filter(g => own.has(g.enrollment_id)),
    documents: d.documents.filter(g => own.has(g.enrollment_id)),
    modules: d.modules.filter(m => m.active && m.visible_to_students && m.url),
    announcements: d.announcements.filter(a => !a.recipient_enrollment_id || own.has(a.recipient_enrollment_id)),
    sempro_sessions: d.sempro_sessions.filter(s => sessionIds.has(s.id)).map(({
      examiner_notes,
      ...s
    }) => s),
    sempro_scores: d.sempro_scores.filter(s => sessionIds.has(s.session_id) && s.published_at),
    notifications: d.notifications.filter(n => n.recipient_id === userId),
    audit_log: []
  };
}
export async function mutateDemo(action, p, userId) {
  // Local mock only: no claim of server security, cross-device sync, or real Auth.
  const d = read();
  const isAdmin = userId === 'admin';
  const now = new Date().toISOString();
  const {
    id: ignoredId,
    ...fields
  } = p;
  const get = (table, rowId) => {
    const row = d[table].find(r => r.id === rowId);
    if (!row) {
      throw new Error('Data tidak ditemukan.');
    }
    return row;
  };
  const own = enrollmentId => {
    const e = get('enrollments', enrollmentId);
    if (!isAdmin && e.student_id !== userId) {
      throw new Error('Akses ditolak.');
    }
    return e;
  };
  const requireAdmin = () => {
    if (!isAdmin) {
      throw new Error('Khusus admin.');
    }
  };
  const notify = (recipient_id, subject) => d.notifications.push({
    id: id(),
    recipient_id,
    subject,
    created_at: now,
    read_at: null
  });
  if (!d.profiles.find(u => u.id === userId && u.active)) {
    throw new Error('Akun tidak aktif.');
  }
  if (d.programs[0].closed_at && !['notification', 'settings', 'access'].includes(action)) {
    throw new Error('Program sudah ditutup.');
  }
  if (['draft', 'submit', 'reopen'].includes(action)) {
    const a = get('task_assignments', p.id);
    const e = own(a.enrollment_id);
    if (action === 'reopen') {
      requireAdmin();
      if (!p.reason?.trim() || a.status !== 'disetujui') {
        throw new Error('ACC dan alasan diperlukan.');
      }
      a.status = 'perlu_revisi';
      a.approved_at = null;
      notify(e.student_id, `Target dibuka ulang: ${p.reason}`);
    } else {
      if (isAdmin || ['menunggu_review', 'disetujui'].includes(a.status)) {
        throw new Error('Status tidak mengizinkan perubahan.');
      }
      if (p.url && !httpsUrl(p.url)) {
        throw new Error('Gunakan tautan HTTPS yang valid.');
      }
      a.draft_url = p.url || '';
      a.draft_note = p.note || '';
      if (action === 'submit') {
        if (!httpsUrl(p.url) || !p.note?.trim()) {
          throw new Error('Tautan HTTPS dan keterangan wajib diisi.');
        }
        d.submissions.push({
          id: id(),
          assignment_id: a.id,
          submitted_by: userId,
          version_no: d.submissions.filter(s => s.assignment_id === a.id).length + 1,
          url: p.url,
          note: p.note,
          submitted_at: now
        });
        a.status = 'menunggu_review';
        notify('admin', 'Pengumpulan baru menunggu review');
      } else if (a.status !== 'perlu_revisi') {
        a.status = 'sedang_dikerjakan';
      }
    }
  } else if (action === 'review') {
    requireAdmin();
    const s = get('submissions', p.id);
    const a = get('task_assignments', s.assignment_id);
    const latest = d.submissions.filter(v => v.assignment_id === a.id).at(-1);
    if (latest.id !== s.id || a.status !== 'menunggu_review') {
      throw new Error('Konflik: muat ulang versi terbaru.');
    }
    if (!['disetujui', 'perlu_revisi'].includes(p.decision) || p.decision === 'perlu_revisi' && !p.note?.trim()) {
      throw new Error('Catatan revisi wajib diisi.');
    }
    d.reviews.push({
      id: id(),
      submission_id: s.id,
      reviewer_id: userId,
      decision: p.decision,
      note: p.note,
      created_at: now
    });
    a.status = p.decision;
    a.approved_at = p.decision === 'disetujui' ? now : null;
    notify(own(a.enrollment_id).student_id, `Review: ${p.decision}`);
  } else if (action === 'title') {
    own(p.enrollment_id);
    if (isAdmin || !Array.isArray(p.titles) || p.titles.length !== 3 || p.titles.some(t => !t.title.trim() || !t.rationale.trim())) {
      throw new Error('Lengkapi tiga alternatif judul dan alasannya.');
    }
    d.title_proposals.filter(t => t.enrollment_id === p.enrollment_id && t.status === 'pending').forEach(t => {
      t.status = 'superseded';
    });
    p.titles.forEach(t => d.title_proposals.push({
      id: id(),
      enrollment_id: p.enrollment_id,
      proposed_title: t.title,
      rationale: t.rationale,
      status: 'pending',
      created_at: now
    }));
    notify('admin', 'Tiga alternatif judul baru');
  } else if (action === 'approve_title' || action === 'revise_title') {
    requireAdmin();
    const t = get('title_proposals', p.id);
    if (t.status !== 'pending') {
      throw new Error('Judul sudah ditinjau.');
    }
    if (action === 'revise_title') {
      if (!p.note?.trim()) {
        throw new Error('Catatan wajib diisi.');
      }
      t.status = 'revision';
      t.review_note = p.note;
    } else {
      own(t.enrollment_id).approved_title = t.proposed_title;
      d.title_proposals.filter(v => v.enrollment_id === t.enrollment_id && v.status === 'pending').forEach(v => {
        v.status = v.id === t.id ? 'approved' : 'superseded';
      });
    }
    notify(own(t.enrollment_id).student_id, action === 'approve_title' ? 'Judul disetujui' : `Revisi judul: ${p.note}`);
  } else if (action === 'research') {
    own(p.enrollment_id).research_summary = p.summary;
  } else if (action === 'guidance') {
    own(p.enrollment_id);
    d.guidance.push({
      ...fields,
      id: id(),
      requested_at: now,
      status: 'requested',
      notes: ''
    });
    notify('admin', 'Permintaan bimbingan baru');
  } else if (action === 'schedule') {
    requireAdmin();
    Object.assign(get('guidance', p.id), {
      scheduled_at: p.scheduled_at,
      notes: p.notes,
      status: p.status
    });
    notify(own(get('guidance', p.id).enrollment_id).student_id, 'Jadwal atau catatan bimbingan diperbarui');
  } else if (action === 'document') {
    const existing = p.id ? get('documents', p.id) : null;
    own(existing?.enrollment_id || p.enrollment_id);
    if (!httpsUrl(p.url)) {
      throw new Error('Gunakan tautan HTTPS.');
    }
    if (existing) {
      Object.assign(existing, { title: p.title, category: p.category, url: p.url });
    } else {
      d.documents.push({ ...fields, id: id(), created_at: now });
    }
  } else if (action === 'module') {
    requireAdmin();
    if (p.url && !httpsUrl(p.url)) {
      throw new Error('Gunakan tautan HTTPS.');
    }
    Object.assign(get('modules', p.id), p, {
      url: p.url || null
    });
  } else if (action === 'announcement') {
    requireAdmin();
    d.announcements.push({
      ...fields,
      id: id(),
      program_id: 'program',
      published_at: now
    });
  } else if (action === 'session') {
    requireAdmin();
    own(p.enrollment_id);
    const session = d.sempro_sessions.find(s => s.enrollment_id === p.enrollment_id);
    if (session) {
      Object.assign(session, fields);
    } else {
      d.sempro_sessions.push({
        ...fields,
        id: id(),
        status: 'scheduled'
      });
    }
  } else if (action === 'score' || action === 'publish_score') {
    requireAdmin();
    get('sempro_sessions', p.session_id);
    if (action === 'score') {
      const result = scoreResult(p.scores);
      const old = d.sempro_scores.find(s => s.session_id === p.session_id);
      if (old?.published_at) {
        throw new Error('Nilai telah dipublikasikan dan dikunci.');
      }
      const value = {
        ...fields,
        ...result,
        published_at: null
      };
      if (old) {
        Object.assign(old, value);
      } else {
        d.sempro_scores.push({
          id: id(),
          ...value
        });
      }
    } else {
      const s = d.sempro_scores.find(s => s.session_id === p.session_id);
      if (!s || s.published_at) {
        throw new Error('Simpan draft lengkap sebelum publikasi.');
      }
      s.published_at = now;
      notify(own(get('sempro_sessions', p.session_id).enrollment_id).student_id, 'Nilai sempro dipublikasikan');
    }
  } else if (action === 'notification') {
    const n = get('notifications', p.id);
    if (n.recipient_id !== userId) {
      throw new Error('Akses ditolak.');
    }
    n.read_at = now;
  } else if (action === 'settings') {
    requireAdmin();
    const program = d.programs[0];
    Object.assign(program, {
      name: p.name,
      starts_on: p.starts_on || null,
      closed_at: p.closed ? now : null
    });
    for (const a of d.task_assignments) {
      a.due_at = deadline(program.starts_on, get('tasks', a.task_id).day_due);
    }
  } else if (action === 'task') {
    requireAdmin();
    let t = d.tasks.find(t => t.id === p.id);
    if (t) {
      Object.assign(t, p);
    } else {
      t = {
        ...p,
        id: id(),
        program_id: 'program',
        sort_order: d.tasks.length
      };
      d.tasks.push(t);
      for (const e of d.enrollments) {
        d.task_assignments.push({
          id: id(),
          task_id: t.id,
          enrollment_id: e.id,
          status: 'belum_dikerjakan'
        });
      }
    }
    for (const a of d.task_assignments.filter(a => a.task_id === t.id)) {
      a.due_at = deadline(d.programs[0].starts_on, t.day_due);
    }
  } else if (action === 'due') {
    requireAdmin();
    get('task_assignments', p.id).due_at = p.due_at;
  } else if (action === 'access') {
    requireAdmin();
    const profile = get('profiles', p.id);
    if (profile.role !== 'student') {
      throw new Error('Hanya akses mahasiswa dapat diubah.');
    }
    profile.active = p.active;
  } else {
    throw new Error('Aksi tidak dikenali.');
  }
  d.audit_log.push({
    id: id(),
    actor_id: userId,
    entity_type: action,
    action,
    entity_id: p.id || p.enrollment_id || null,
    created_at: now,
    metadata: action === 'reopen' ? {
      reason: p.reason
    } : {}
  });
  localStorage.setItem(key, JSON.stringify(d));
}
