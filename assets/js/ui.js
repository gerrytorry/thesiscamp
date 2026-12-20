import { state, user, admin, program, activeTasks, assignments, nameOf } from './state.js';
import { demoMode, isLocal } from './config.js';
import { statuses, aspects, weights, scoreResult, progress, overdue, programDay, formatDate, httpsUrl } from './utils.js';
export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) {
      continue;
    }
    if (key.startsWith('on')) {
      node.addEventListener(key.slice(2), value);
    } else if (key === 'class') {
      node.className = value;
    } else if (key === 'value') {
      node.value = value;
    } else if (key === 'checked') {
      node.checked = value;
    } else {
      node.setAttribute(key, value === true ? '' : value);
    }
  }
  for (const child of children.flat(Infinity)) {
    if (child != null && child !== false) {
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
  }
  return node;
}
export const button = (label, action, id = '', kind = '') => h('button', {
  type: 'button',
  class: `btn ${kind}`,
  'data-action': action,
  'data-id': id
}, label);
export const link = (label, url) => httpsUrl(url) ? h('a', {
  href: url,
  target: '_blank',
  rel: 'noopener noreferrer',
  class: 'doc-link'
}, label, ' ↗') : h('span', {
  class: 'muted'
}, 'Belum tersedia');
const empty = text => h('div', {
  class: 'empty'
}, h('span', {
  class: 'empty-icon',
  'aria-hidden': true
}, '◇'), h('p', {}, text));
const badge = (text, kind = '') => h('span', {
  class: `badge ${kind}`
}, text);
const section = (title, content, action) => h('section', {
  class: 'panel'
}, h('div', {
  class: 'section-heading'
}, h('h2', {}, title), action), content);
const enrollmentSelect = (id = 'enrollment_id', all = false) => field('Mahasiswa', id, 'select', state.student, {
  options: [...(all ? [['', 'Semua mahasiswa']] : []), ...state.data.enrollments.map(e => [e.id, nameOf(e.id)])]
});
export function field(label, name, type = 'text', value = '', opts = {}) {
  const attrs = {
    name,
    id: `field-${name}`,
    required: opts.required !== false,
    ...(opts.min != null ? {
      min: opts.min
    } : {}),
    ...(opts.max != null ? {
      max: opts.max
    } : {}),
    ...(opts.step ? {
      step: opts.step
    } : {})
  };
  let input;
  if (type === 'textarea') {
    input = h('textarea', {
      ...attrs,
      rows: 4,
      maxlength: 10000
    }, value || '');
  } else if (type === 'select') {
    input = h('select', attrs, opts.options.map(([v, label]) => h('option', {
      value: v,
      selected: String(value) === String(v)
    }, label)));
  } else {
    input = h('input', {
      ...attrs,
      type,
      value: type === 'checkbox' ? 'on' : value ?? '',
      ...(type === 'checkbox' ? {
        checked: Boolean(value),
        required: false
      } : {}),
      ...(type === 'text' ? {
        maxlength: 300
      } : {}),
      ...(type === 'password' ? {
        minlength: 8,
        autocomplete: 'current-password'
      } : {}),
      ...(type === 'email' ? {
        autocomplete: 'username'
      } : {})
    });
  }
  return h('div', {
    class: type === 'checkbox' ? 'check-field' : 'field'
  }, h('label', {
    for: `field-${name}`
  }, label), input);
}
const navItems = [['beranda', '⌂', 'Beranda'], ['mahasiswa', '♙', 'Mahasiswa'], ['profil', '♙', 'Profil penelitian'], ['timeline', '▦', 'Timeline & target'], ['tugas', '☑', 'Tugas saya'], ['bimbingan', '◷', 'Bimbingan'], ['revisi', '↻', 'Review & revisi'], ['dokumen', '▤', 'Dokumen'], ['modul', '▥', 'Modul belajar'], ['sempro', '◇', 'Seminar proposal'], ['pengumuman', '◉', 'Pengumuman'], ['notifikasi', '♧', 'Notifikasi'], ['pengaturan', '⚙', 'Pengaturan']];
const visibleNav = () => navItems.filter(([key]) => admin() ? !['profil', 'tugas'].includes(key) : key !== 'mahasiswa');
function navLink([key, icon, label]) {
  return h('a', {
    href: `#${key}`,
    class: state.page === key ? 'active' : '',
    ...(state.page === key ? {
      'aria-current': 'page'
    } : {})
  }, h('span', {
    class: 'nav-icon',
    'aria-hidden': true
  }, icon), label);
}
export function renderLogin(message = '') {
  document.getElementById('app').replaceChildren(h('main', {
    class: 'login-page',
    id: 'content'
  }, h('section', {
    class: 'login-intro'
  }, h('div', {
    class: 'brand'
  }, h('img', { class: 'brand-mark', src: './assets/images/thesiscamp-mark.png', alt: '' }), 'ThesisCamp'), h('div', {}, h('p', {
    class: 'muted'
  }, '10-Day Research & Proposal Program'), h('h1', {}, 'Dari ide penelitian,', h('br'), 'menjadi proposal', h('br'), 'yang siap diuji.'), h('p', {}, 'Ruang kerja terarah untuk menyusun BAB I–III, menerima bimbingan, dan menyiapkan seminar proposal.'), h('div', {
    class: 'login-steps'
  }, ['01 Pilih masalah', '02 Susun proposal', '03 Uji pemahaman'].map(t => h('span', {}, t)))), h('small', {}, 'Program simulasi pembelajaran • Bukan platform resmi kampus')), h('section', {
    class: 'login-box'
  }, h('h2', {}, 'Selamat datang kembali'), h('p', {
    class: 'muted'
  }, 'Masuk dengan akun yang telah disiapkan pembimbing.'), message && h('p', {
    class: 'error',
    role: 'alert'
  }, message), demoMode ? h('div', {}, badge('DEMO LOKAL', 'amber'), h('p', {}, 'Data simulasi hanya disimpan di browser ini. Tidak ada sinkronisasi lintas perangkat.'), ['admin', 'student-a', 'student-b'].map((id, i) => button(['Masuk sebagai pembimbing', 'Masuk sebagai mahasiswa A', 'Masuk sebagai mahasiswa B'][i], 'demo-login', id))) : h('form', {
    'data-form': 'login'
  }, field('Email', 'email', 'email'), field('Sandi', 'password', 'password'), h('button', {
    class: 'btn primary',
    type: 'submit'
  }, 'Masuk'), button('Lupa sandi?', 'reset-password')), isLocal && !demoMode && h('a', {
    href: '?demo=1',
    class: 'local-demo'
  }, 'Buka demo lokal terisolasi'), h('p', {
    class: 'small muted'
  }, 'Akses terbatas untuk peserta. Hubungi pembimbing jika belum memiliki akun.'))));
}
function programStrip() {
  const day = programDay(program()?.starts_on, state.data.now);
  return h('section', {
    class: 'program-strip'
  }, h('div', {}, h('span', {
    class: 'muted small'
  }, 'Perjalanan proposal'), h('strong', {}, program()?.closed_at ? 'Program ditutup' : day.label)), h('div', {
    class: 'day-track',
    'aria-label': day.label
  }, Array.from({
    length: 10
  }, (_, i) => h('div', {
    class: `day ${i + 1 === day.day ? 'current' : ''} ${i + 1 < day.day ? 'past' : ''}`
  }, h('span', {}, i + 1), h('small', {}, i === 9 ? 'Sempro' : `Hari ${i + 1}`)))), h('p', {
    class: 'small muted'
  }, 'Zona waktu WIB', h('br'), formatDate(program()?.starts_on)));
}
export function render() {
  const title = visibleNav().find(n => n[0] === state.page)?.[2] || 'Menu lainnya';
  const unread = state.data.notifications.filter(n => !n.read_at).length;
  const content = pages[state.page]?.() || morePage();
  document.title = `${title} · ThesisCamp`;
  document.getElementById('app').replaceChildren(h('aside', {
    class: 'sidebar'
  }, h('a', {
    href: '#beranda',
    class: 'brand'
  }, h('img', { class: 'brand-mark', src: './assets/images/thesiscamp-mark.png', alt: '' }), 'ThesisCamp'), h('p', {
    class: 'brand-caption'
  }, '10-Day Research & Proposal Program'), h('nav', {
    'aria-label': 'Navigasi utama'
  }, visibleNav().map(navLink)), h('div', {
    class: 'sidebar-footer'
  }, h('p', {}, 'Proposal yang baik', h('br'), h('strong', {}, 'dimulai dari proses.')), h('small', {}, 'Simulasi penelitian teknik'))), h('div', {
    class: 'workspace'
  }, demoMode && h('div', {
    class: 'demo-banner'
  }, 'DEMO • Data lokal browser, tanpa sinkronisasi antarperangkat'), h('header', {
    class: 'topbar'
  }, h('a', { href: '#beranda', class: 'mobile-brand', 'aria-label': 'ThesisCamp Beranda' }, h('img', { src: './assets/images/thesiscamp-mark.png', alt: '' })), h('div', {}, h('span', {
    class: 'muted small'
  }, 'Ruang penelitian / '), h('strong', {}, title)), h('div', {
    class: 'topbar-actions'
  }, button('↻', 'refresh', '', 'icon'), button('◐', 'theme', '', 'icon'), h('a', {
    href: '#notifikasi',
    class: 'notification-link',
    'aria-label': `Notifikasi, ${unread} belum dibaca`
  }, '♧', unread > 0 && badge(unread, 'blue')), h('div', {
    class: 'user-chip'
  }, h('span', {
    class: 'avatar'
  }, user().display_name.slice(0, 1)), h('div', {}, h('strong', {}, user().display_name), h('small', {}, admin() ? 'Pembimbing' : 'Mahasiswa'))), button('Keluar', 'logout', '', 'quiet'))), h('main', {
    id: 'content',
    tabindex: '-1'
  }, h('div', {
    class: 'page-heading'
  }, h('div', {}, h('h1', {}, state.page === 'beranda' ? admin() ? 'Setiap langkah, lebih terarah.' : `Halo, ${user().display_name}.` : title), h('p', {
    class: 'muted'
  }, state.page === 'beranda' ? 'Pantau proses, tuntaskan target, dan bangun proposal dengan percaya diri.' : '10 hari untuk menata penelitian dan menyiapkan proposal.')), state.page === 'beranda' && h('a', {
    class: 'btn primary',
    href: admin() ? '#revisi' : '#tugas'
  }, admin() ? 'Tinjau pengumpulan' : 'Lihat tugas saya')), programStrip(), content, h('footer', {
    class: 'page-footer'
  }, 'ThesisCamp · Simulasi seminar proposal BAB I–III', h('span', {}, `Diperbarui ${formatDate(state.data.now, true)} WIB`)))), h('nav', {
    class: 'bottom-nav',
    'aria-label': 'Navigasi mobile'
  }, [['beranda', '⌂', 'Beranda'], [admin() ? 'timeline' : 'tugas', '☑', 'Tugas'], ['bimbingan', '◷', 'Bimbingan'], ['lainnya', '☰', 'Lainnya']].map(navLink)));
  document.querySelector('[data-action="refresh"]')?.setAttribute('aria-label', 'Muat ulang data');
  document.querySelector('[data-action="theme"]')?.setAttribute('aria-label', 'Ganti tema terang atau gelap');
}
function studentCard(e) {
  const p = progress(assignments(e.id));
  const pending = assignments(e.id).filter(a => a.status === 'menunggu_review').length;
  return h('article', {
    class: 'student-card'
  }, h('div', {
    class: 'student-heading'
  }, h('span', {
    class: 'avatar large'
  }, nameOf(e.id).slice(0, 1)), h('div', {}, h('h3', {}, nameOf(e.id)), h('p', {
    class: 'muted small'
  }, 'Peserta program proposal')), badge(p.percent === 100 ? 'Tuntas' : 'Dalam proses', p.percent === 100 ? 'green' : 'blue')), h('p', {
    class: 'research-title'
  }, e.approved_title || 'Judul penelitian belum disetujui'), h('div', {
    class: 'progress-heading'
  }, h('span', {}, 'Progres target'), h('strong', {}, `${p.percent}%`)), h('progress', {
    value: p.percent,
    max: 100,
    'aria-label': `Progres ${nameOf(e.id)}`
  }), h('div', {
    class: 'student-footer'
  }, h('span', {
    class: 'small muted'
  }, `${p.approved} dari ${p.count} target ACC${p.count ? '' : ' · Belum ada target aktif'}`), pending > 0 ? badge(`${pending} menunggu review`, 'amber') : h('span', {
    class: 'small muted'
  }, 'Belum ada antrean')), admin() && button('Lihat penelitian', 'student-detail', e.id, 'quiet'));
}
function dashboard() {
  const list = assignments();
  const values = [['Target aktif', list.length, admin() ? 'Target dari seluruh peserta' : 'Target penelitian saya'], ['Menunggu review', list.filter(a => a.status === 'menunggu_review').length, 'Pengumpulan untuk ditinjau'], ['Perlu revisi', list.filter(a => a.status === 'perlu_revisi').length, 'Kesempatan menyempurnakan'], ['Lewat tenggat', list.filter(a => overdue(a, state.data.now)).length, 'Belum memperoleh ACC']];
  return h('div', {}, h('div', {
    class: 'stats-grid'
  }, values.map(([label, value, caption], i) => h('article', {
    class: `stat stat-${i}`
  }, h('p', {}, label), h('strong', {}, value), h('small', {
    class: 'muted'
  }, caption)))), h('div', {
    class: 'students-grid'
  }, state.data.enrollments.map(studentCard)), h('div', {
    class: 'dashboard-grid'
  }, section(admin() ? 'Antrean review terbaru' : 'Target berikutnya', taskRows(list.filter(a => admin() ? a.status === 'menunggu_review' : a.status !== 'disetujui').slice(0, 4)), h('a', {
    href: admin() ? '#revisi' : '#tugas'
  }, 'Lihat semua')), section('Catatan program', h('div', {
    class: 'notes-list'
  }, state.data.announcements.length ? state.data.announcements.slice().reverse().slice(0, 3).map(a => h('article', {}, h('small', {
    class: 'muted'
  }, formatDate(a.published_at)), h('h3', {}, a.title), h('p', {}, a.body))) : empty('Belum ada pengumuman dari pembimbing.')))), admin() && section('Aktivitas terbaru', state.data.audit_log.length ? h('div', {
    class: 'activity-list'
  }, state.data.audit_log.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8).map(a => h('p', {}, h('strong', {}, state.data.profiles.find(p => p.id === a.actor_id)?.display_name || 'Pengguna'), ` · ${a.action}`, h('small', {
    class: 'muted'
  }, formatDate(a.created_at, true))))) : empty('Aktivitas pengajuan dan review akan tercatat di sini.')));
}
function taskRows(list) {
  if (!list.length) {
    return empty('Belum ada target untuk ditampilkan.');
  }
  return h('div', {
    class: 'task-list'
  }, list.map(a => {
    const t = state.data.tasks.find(t => t.id === a.task_id);
    return h('article', {
      class: 'task-row'
    }, h('div', {
      class: 'task-day'
    }, h('small', {}, 'Hari'), h('strong', {}, t.day_due)), h('div', {
      class: 'task-info'
    }, h('h3', {}, t.title), h('p', {
      class: 'small muted'
    }, admin() ? `${nameOf(a.enrollment_id)} · ${formatDate(a.due_at, true)} WIB` : t.description), h('div', {
      class: 'badges'
    }, badge(statuses[a.status], a.status === 'disetujui' ? 'green' : a.status === 'perlu_revisi' ? 'amber' : 'neutral'), overdue(a, state.data.now) && badge('Lewat tenggat', 'red'))), button(admin() ? 'Tinjau' : 'Buka tugas', 'assignment', a.id, 'quiet'));
  }));
}
function filters() {
  return h('form', {
    class: 'filters',
    'data-form': 'filter'
  }, admin() && enrollmentSelect('student', true), field('Status', 'status', 'select', state.status, {
    required: false,
    options: [['', 'Semua status'], ...Object.entries(statuses)]
  }), h('button', {
    type: 'submit',
    class: 'btn'
  }, 'Terapkan'));
}
function taskPage() {
  const list = assignments(state.student).filter(a => !state.status || state.status === a.status);
  return h('div', {}, filters(), section('Target penelitian', taskRows(list), admin() && button('Tambah target', 'task-new')), admin() && section('Kelola template target', h('div', {
    class: 'template-list'
  }, state.data.tasks.slice().sort((a, b) => a.sort_order - b.sort_order).map(t => h('div', {}, h('span', {}, t.title, !t.active && ' · Nonaktif'), button('Edit', 'task-edit', t.id, 'quiet')))), null));
}
function timelinePage() {
  return h('div', {}, h('div', {
    class: 'timeline-grid'
  }, Array.from({
    length: 10
  }, (_, i) => h('section', {
    class: 'timeline-day'
  }, h('h2', {}, `Hari ${i + 1}`), h('p', {
    class: 'muted small'
  }, i === 9 ? 'Seminar proposal' : i < 2 ? 'Fondasi penelitian' : i < 8 ? 'Penyusunan BAB I–III' : 'Finalisasi proposal'), activeTasks().filter(t => t.day_start <= i + 1 && t.day_due >= i + 1).map(t => h('p', {}, t.title))))), taskPage());
}
function profilePage() {
  return h('div', {}, admin() && h('div', {
    class: 'students-grid'
  }, state.data.enrollments.map(studentCard)), state.data.enrollments.filter(e => !state.student || state.student === e.id).map(e => section(nameOf(e.id), h('div', {}, h('h3', {}, e.approved_title || 'Belum ada judul yang disetujui'), h('p', {
    class: 'prewrap'
  }, e.research_summary || 'Ringkasan penelitian belum diisi.'), button('Edit ringkasan', 'research', e.id), !admin() && button(e.approved_title ? 'Ajukan perubahan judul' : 'Ajukan tiga judul', 'title', e.id), h('div', {
    class: 'proposal-list'
  }, state.data.title_proposals.filter(t => t.enrollment_id === e.id).slice().reverse().map(t => h('article', {}, badge({
    pending: 'Menunggu review',
    approved: 'Disetujui',
    revision: 'Perlu revisi',
    superseded: 'Riwayat'
  }[t.status]), h('h3', {}, t.proposed_title), h('p', {
    class: 'prewrap'
  }, t.rationale), t.review_note && h('p', {
    class: 'review-note'
  }, t.review_note), admin() && t.status === 'pending' && h('div', {
    class: 'actions'
  }, button('ACC judul', 'approve-title', t.id, 'primary'), button('Minta revisi', 'revise-title', t.id)))))))));
}
function guidancePage() {
  return section('Bimbingan penelitian', h('div', {}, state.data.guidance.length ? state.data.guidance.slice().reverse().map(g => h('article', {
    class: 'record'
  }, h('div', {
    class: 'section-heading'
  }, h('h3', {}, g.topic), badge({
    requested: 'Diajukan',
    scheduled: 'Terjadwal',
    completed: 'Selesai',
    cancelled: 'Dibatalkan'
  }[g.status])), admin() && h('p', {}, nameOf(g.enrollment_id)), h('p', {
    class: 'muted'
  }, `Usulan: ${formatDate(g.preferred_time, true)} WIB`), h('p', {}, `Jadwal: ${formatDate(g.scheduled_at, true)} WIB`), h('p', {
    class: 'prewrap'
  }, g.notes || 'Belum ada catatan pembimbing.'), admin() && button('Jadwalkan & catat', 'schedule', g.id))) : empty('Ajukan waktu dan topik untuk memulai bimbingan.')), !admin() && button('Ajukan bimbingan', 'guidance-new', '', 'primary'));
}
function revisionsPage() {
  const list = assignments(state.student).filter(a => a.status === 'menunggu_review' || a.status === 'perlu_revisi');
  return h('div', {}, filters(), section('Review & tindak lanjut', taskRows(list.filter(a => !state.status || a.status === state.status))));
}
function documentsPage() {
  return section('Dokumen penelitian', h('div', {}, h('p', {
    class: 'notice'
  }, 'Pastikan izin Google Drive sudah diberikan kepada pembimbing dan pemilik dokumen. Aplikasi tidak dapat memeriksa izin Drive secara otomatis.'), state.data.documents.length ? state.data.documents.map(d => h('article', {
    class: 'record'
  }, badge(d.category), h('h3', {}, d.title), admin() && h('p', {
    class: 'muted small'
  }, nameOf(d.enrollment_id)), link('Buka dokumen', d.url), button('Edit dokumen', 'document-edit', d.id, 'quiet'))) : empty('Tambahkan tautan dokumen penelitian. File tetap tersimpan di Google Drive.')), button('Tambah dokumen', 'document-new', '', 'primary'));
}
function modulesPage() {
  return section('Perpustakaan modul', state.data.modules.length ? h('div', {
    class: 'module-grid'
  }, state.data.modules.slice().sort((a, b) => a.sort_order - b.sort_order).map(m => h('article', {
    class: 'module-card'
  }, h('span', {
    class: 'module-icon',
    'aria-hidden': true
  }, '▥'), h('h3', {}, m.title.replaceAll('_', ' ')), h('p', {
    class: 'muted'
  }, m.description), h('div', {
    class: 'badges'
  }, admin() && badge(m.visible_to_students ? 'Untuk mahasiswa' : 'Khusus pembimbing'), !m.active && badge('Nonaktif')), link('Buka modul', m.url), admin() && button('Kelola modul', 'module', m.id, 'quiet')))) : empty('Belum ada modul yang tersedia. Pembimbing akan memasang tautan modul.'));
}
function semproPage() {
  return h('div', {}, section('Alur seminar proposal', h('div', {
    class: 'sempro-flow'
  }, [['Pembukaan', 5], ['Presentasi', 15], ['Tanya jawab', 30], ['Evaluasi', 10]].map(([title, minutes]) => h('div', {}, h('strong', {}, `${minutes} menit`), h('span', {}, title)))), null), state.data.enrollments.map(e => {
    const session = state.data.sempro_sessions.find(s => s.enrollment_id === e.id);
    const score = state.data.sempro_scores.find(s => s.session_id === session?.id);
    const result = score && scoreResult(score.scores);
    return section(nameOf(e.id), h('div', {}, h('p', {}, `Jadwal: ${formatDate(session?.scheduled_at, true)} WIB`), admin() && session?.examiner_notes && h('p', {
      class: 'prewrap'
    }, `Catatan penguji: ${session.examiner_notes}`), score ? h('div', {}, badge(score.published_at ? 'Dipublikasikan' : 'Draft — khusus pembimbing', score.published_at ? 'green' : 'amber'), h('div', {
      class: 'score-total'
    }, `${result.total.toFixed(1)}`, h('small', {}, '/ 100')), h('h3', {}, result.decision), h('div', {
      class: 'rubric'
    }, aspects.map((aspect, i) => h('p', {}, h('span', {}, `${aspect} (${weights[i]}%)`), h('strong', {}, score.scores[i])))), h('p', {
      class: 'prewrap'
    }, score.feedback), admin() && !score.published_at && h('div', {
      class: 'actions'
    }, button('Edit draft nilai', 'score', session.id), button('Publikasikan nilai', 'publish-score', session.id, 'primary'))) : h('p', {
      class: 'muted'
    }, 'Nilai belum dipublikasikan.'), admin() && session && !score && button('Isi rubrik penilaian', 'score', session.id), h('p', {
      class: 'small muted'
    }, 'Keputusan mengikuti aturan simulasi ThesisCamp, bukan kebijakan perguruan tinggi.')), admin() && button('Atur jadwal & pertanyaan', 'session', e.id));
  }));
}
function announcementsPage() {
  return section('Pengumuman program', state.data.announcements.length ? state.data.announcements.slice().reverse().map(a => h('article', {
    class: 'record'
  }, h('small', {
    class: 'muted'
  }, `${formatDate(a.published_at, true)} · ${a.recipient_enrollment_id ? nameOf(a.recipient_enrollment_id) : 'Semua peserta'}`), h('h3', {}, a.title), h('p', {
    class: 'prewrap'
  }, a.body))) : empty('Belum ada pengumuman.'), admin() && button('Buat pengumuman', 'announcement-new', '', 'primary'));
}
function notificationsPage() {
  return section('Notifikasi pribadi', state.data.notifications.length ? state.data.notifications.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).map(n => h('article', {
    class: 'record'
  }, badge(n.read_at ? 'Dibaca' : 'Baru', n.read_at ? '' : 'blue'), h('h3', {}, n.subject), h('p', {
    class: 'muted small'
  }, formatDate(n.created_at, true)), !n.read_at && button('Tandai dibaca', 'notification', n.id))) : empty('Anda sudah mengikuti semua pembaruan.'));
}
function settingsPage() {
  return section('Pengaturan program', h('div', {}, h('p', {}, `${user().display_name} · ${admin() ? 'Pembimbing' : 'Mahasiswa'}`), admin() && h('div', {}, h('p', {}, `Tanggal mulai: ${formatDate(program()?.starts_on)}`), h('p', {}, 'Perubahan tanggal mulai menghitung ulang semua tenggat. Perubahan target aktif akan mengubah denominator progres.'), button('Edit pengaturan', 'settings', '', 'primary')), admin() && h('div', {
    class: 'access-list'
  }, state.data.profiles.filter(p => p.role === 'student').map(p => h('p', {}, `${p.display_name} · ${p.active ? 'Aktif' : 'Nonaktif'} `, button('Atur akses', 'access', p.id)))), !demoMode && button('Kirim email pemulihan sandi', 'reset-password'), button('Keluar dari akun', 'logout'), h('p', {
    class: 'muted small'
  }, demoMode ? 'DEMO: perubahan tersimpan di browser ini saja. Gunakan akun berbeda melalui logout untuk menguji alur.' : 'Data disimpan melalui Supabase. Muat ulang untuk menerima perubahan terbaru.')));
}
function morePage() {
  return section('Semua menu', h('nav', {
    class: 'more-menu',
    'aria-label': 'Semua menu'
  }, visibleNav().map(navLink)));
}
const pages = {
  beranda: dashboard,
  mahasiswa: profilePage,
  profil: profilePage,
  tugas: taskPage,
  timeline: timelinePage,
  bimbingan: guidancePage,
  revisi: revisionsPage,
  dokumen: documentsPage,
  modul: modulesPage,
  sempro: semproPage,
  pengumuman: announcementsPage,
  notifikasi: notificationsPage,
  pengaturan: settingsPage,
  lainnya: morePage
};
export function assignmentDialog(id) {
  const a = state.data.task_assignments.find(a => a.id === id);
  if (!a) {
    throw new Error('Target tidak ditemukan atau tidak dapat diakses.');
  }
  const task = state.data.tasks.find(t => t.id === a.task_id);
  const history = state.data.submissions.filter(s => s.assignment_id === id).sort((a, b) => b.version_no - a.version_no);
  const latest = history[0];
  return {
    title: task.title,
    body: h('div', {}, h('p', {}, task.description), h('p', {
      class: 'muted small'
    }, `${nameOf(a.enrollment_id)} · ${formatDate(a.due_at, true)} WIB`), badge(statuses[a.status]), overdue(a, state.data.now) && badge('Lewat tenggat', 'red'), admin() && h('div', {
      class: 'actions'
    }, button('Ubah tenggat', 'due', a.id), a.status === 'disetujui' && button('Buka ulang ACC', 'reopen', a.id)), !admin() && !['menunggu_review', 'disetujui'].includes(a.status) && h('form', {
      'data-form': 'assignment',
      'data-id': id
    }, field('Tautan dokumen HTTPS', 'url', 'url', a.draft_url || '', {
      required: false
    }), field('Keterangan / catatan perubahan', 'note', 'textarea', a.draft_note || '', {
      required: false
    }), h('p', {
      class: 'small muted'
    }, 'Pastikan pembimbing memiliki akses Google Drive. Tautan dan keterangan wajib untuk pengiriman.'), h('p', {
      class: 'form-error',
      role: 'alert'
    }), h('div', {
      class: 'actions'
    }, h('button', {
      class: 'btn',
      type: 'submit',
      name: 'intent',
      value: 'draft'
    }, 'Simpan draft'), h('button', {
      class: 'btn primary',
      type: 'submit',
      name: 'intent',
      value: 'submit'
    }, 'Kirim untuk review'))), admin() && latest && a.status === 'menunggu_review' && h('form', {
      'data-form': 'review',
      'data-id': latest.id
    }, field('Catatan pembimbing', 'note', 'textarea', '', {
      required: false
    }), field('Keputusan', 'decision', 'select', 'perlu_revisi', {
      options: [['perlu_revisi', 'Perlu revisi'], ['disetujui', 'ACC / Disetujui']]
    }), h('p', {
      class: 'form-error',
      role: 'alert'
    }), h('button', {
      class: 'btn primary',
      type: 'submit'
    }, 'Konfirmasi review')), h('h3', {}, 'Riwayat versi & review'), history.length ? history.map(s => h('article', {
      class: 'record'
    }, h('h4', {}, `Versi ${s.version_no} · ${formatDate(s.submitted_at, true)}`), link('Buka pengumpulan', s.url), h('p', {
      class: 'prewrap'
    }, s.note), state.data.reviews.filter(r => r.submission_id === s.id).map(r => h('blockquote', {}, h('strong', {}, statuses[r.decision]), h('p', {
      class: 'prewrap'
    }, r.note || 'Tidak ada catatan tambahan.'), h('small', {}, formatDate(r.created_at, true)))))) : empty('Belum ada pengumpulan.'))
  };
}
const dateInput = value => value ? new Date(new Date(value).getTime() + 7 * 3600000).toISOString().slice(0, 16) : '';
export function formDialog(action, id) {
  const d = state.data;
  let title,
    fields,
    actual = action;
  let enrollmentId = state.student || d?.enrollments[0]?.id;
  if (action === 'title') {
    title = 'Tiga alternatif judul';
    fields = [h('p', {}, 'Judul yang sudah ACC tetap berlaku sampai pengajuan baru disetujui.'), ...[1, 2, 3].flatMap(i => [field(`Alternatif ${i}`, `title${i}`), field(`Alasan dan masalah ${i}`, `rationale${i}`, 'textarea')])];
  } else if (action === 'research') {
    title = 'Ringkasan penelitian';
    fields = [field('Masalah, urgensi, metode awal, dan data potensial', 'summary', 'textarea', d.enrollments.find(e => e.id === id).research_summary)];
  } else if (action === 'guidance-new') {
    title = 'Ajukan bimbingan';
    actual = 'guidance';
    fields = [field('Topik bimbingan', 'topic'), field('Usulan waktu (WIB)', 'preferred_time', 'datetime-local')];
  } else if (action === 'schedule') {
    const g = d.guidance.find(g => g.id === id);
    title = 'Jadwal & catatan bimbingan';
    fields = [field('Jadwal (WIB)', 'scheduled_at', 'datetime-local', dateInput(g.scheduled_at), {
      required: false
    }), field('Status', 'status', 'select', g.status, {
      options: [['requested', 'Diajukan'], ['scheduled', 'Terjadwal'], ['completed', 'Selesai'], ['cancelled', 'Dibatalkan']]
    }), field('Catatan pembimbing', 'notes', 'textarea', g.notes, {
      required: false
    })];
  } else if (action === 'document-new' || action === 'document-edit') {
    const doc = d.documents.find(doc => doc.id === id);
    title = doc ? 'Edit dokumen' : 'Tambah dokumen';
    if (doc) enrollmentId = doc.enrollment_id;
    actual = 'document';
    fields = [admin() && !doc && enrollmentSelect(), field('Judul dokumen', 'title', 'text', doc?.title), field('Kategori', 'category', 'select', doc?.category || 'Proposal', {
      options: ['Proposal', 'Referensi', 'Presentasi', 'Lainnya'].map(v => [v, v])
    }), field('Tautan HTTPS', 'url', 'url', doc?.url), h('p', {
      class: 'notice'
    }, 'Periksa izin Drive secara terpisah sebelum menyimpan.')];
  } else if (action === 'module') {
    const m = d.modules.find(m => m.id === id);
    title = 'Kelola modul';
    fields = [field('Judul', 'title', 'text', m.title), field('Deskripsi', 'description', 'textarea', m.description, {
      required: false
    }), field('Tautan HTTPS (kosong = belum tersedia)', 'url', 'url', m.url, {
      required: false
    }), field('Terlihat oleh mahasiswa', 'visible_to_students', 'checkbox', m.visible_to_students), field('Aktif', 'active', 'checkbox', m.active)];
  } else if (action === 'announcement-new') {
    title = 'Buat pengumuman';
    actual = 'announcement';
    fields = [enrollmentSelect('recipient_enrollment_id', true), field('Judul', 'title'), field('Isi pengumuman', 'body', 'textarea')];
  } else if (action === 'session') {
    const s = d.sempro_sessions.find(s => s.enrollment_id === id);
    title = 'Atur seminar proposal';
    fields = [field('Jadwal (WIB)', 'scheduled_at', 'datetime-local', dateInput(s?.scheduled_at)), field('Pertanyaan / catatan privat penguji', 'examiner_notes', 'textarea', s?.examiner_notes, {
      required: false
    })];
  } else if (action === 'score') {
    const score = d.sempro_scores.find(s => s.session_id === id);
    title = 'Draft rubrik sempro';
    fields = [...aspects.map((aspect, i) => field(`${aspect} — ${weights[i]}%`, `score${i}`, 'number', score?.scores[i] ?? '', {
      min: 0,
      max: 100,
      step: '0.1'
    })), field('Komentar dan revisi akhir', 'feedback', 'textarea', score?.feedback || '', {
      required: false
    }), h('output', {
      id: 'score-preview',
      class: 'notice'
    }, 'Isi enam aspek untuk menghitung nilai akhir.')];
  } else if (action === 'settings') {
    title = 'Pengaturan program';
    fields = [field('Nama program', 'name', 'text', program().name), field('Tanggal mulai (WIB)', 'starts_on', 'date', program().starts_on, {
      required: false
    }), field('Tutup program (menghentikan mutasi)', 'closed', 'checkbox', Boolean(program().closed_at)), h('p', {
      class: 'notice'
    }, 'Perubahan tanggal mulai menghitung ulang semua tenggat. Riwayat pengumpulan tetap tersimpan.')];
  } else if (action === 'task-new' || action === 'task-edit') {
    actual = 'task';
    const t = d.tasks.find(t => t.id === id);
    title = t ? 'Edit target' : 'Tambah target';
    fields = [field('Judul target', 'title', 'text', t?.title), field('Bukti minimal / deskripsi', 'description', 'textarea', t?.description || '', {
      required: false
    }), field('Hari mulai', 'day_start', 'number', t?.day_start || 1, {
      min: 1,
      max: 10
    }), field('Hari tenggat', 'day_due', 'number', t?.day_due || 1, {
      min: 1,
      max: 10
    }), field('Target aktif', 'active', 'checkbox', t?.active ?? true), h('p', {
      class: 'notice'
    }, 'Mengaktifkan atau menonaktifkan target mengubah denominator progres seluruh peserta. Mengedit template menghitung ulang tenggat target ini.')];
  } else if (action === 'due') {
    title = 'Ubah tenggat individu';
    fields = [field('Tenggat (WIB)', 'due_at', 'datetime-local', dateInput(d.task_assignments.find(a => a.id === id).due_at))];
  } else if (action === 'reopen') {
    title = 'Buka ulang target ACC';
    fields = [field('Alasan membuka ulang', 'reason', 'textarea'), h('p', {
      class: 'notice'
    }, 'Progres akan berkurang dan alasan dicatat pada audit.')];
  } else if (action === 'revise-title') {
    actual = 'revise_title';
    title = 'Minta revisi judul';
    fields = [field('Catatan revisi', 'note', 'textarea')];
  } else if (action === 'access') {
    const profile = d.profiles.find(p => p.id === id);
    title = `Akses ${profile.display_name}`;
    fields = [field('Akun aktif', 'active', 'checkbox', profile.active), h('p', {
      class: 'notice'
    }, 'Menonaktifkan akun menghentikan akses data dan pengajuan mahasiswa tersebut.')];
  } else if (action === 'reset-password') {
    title = 'Pemulihan sandi';
    fields = [field('Email akun', 'email', 'email')];
  } else if (action === 'update-password') {
    title = 'Sandi baru';
    fields = [field('Sandi baru (minimal 8 karakter)', 'password', 'password')];
  } else {
    throw new Error('Form tidak tersedia.');
  }
  return {
    title,
    body: h('form', {
      'data-form': actual,
      'data-id': id,
      'data-enrollment': enrollmentId
    }, fields, h('p', {
      class: 'form-error',
      role: 'alert'
    }), h('div', {
      class: 'actions'
    }, button('Batal', 'close-dialog'), h('button', {
      type: 'submit',
      class: 'btn primary'
    }, 'Simpan')))
  };
}
export function showDialog({
  title,
  body
}) {
  const dialog = document.getElementById('dialog');
  dialog.replaceChildren(h('div', {
    class: 'dialog-heading'
  }, h('h2', {
    id: 'dialog-title'
  }, title), button('Tutup', 'close-dialog', '', 'quiet')), body);
  if (!dialog.open) {
    dialog.showModal();
  }
}
