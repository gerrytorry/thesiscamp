import { demoMode } from './config.js';
import { currentUser, login, logout, resetPassword, updatePassword, getClient, recoverySession } from './auth.js';
import { loadData, mutate } from './api.js';
import { state, user, admin } from './state.js';
import { render, renderLogin, assignmentDialog, formDialog, showDialog, h, button } from './ui.js';
import { scoreResult, httpsUrl } from './utils.js';
const app = document.getElementById('app');
const dialog = document.getElementById('dialog');
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    dialog.replaceChildren();
  }
});
let recovery = false;
document.documentElement.dataset.theme = localStorage.getItem('thesiscamp-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
function feedback(message, error = false) {
  const box = document.getElementById('feedback');
  box.textContent = message;
  box.className = error ? 'visible error' : 'visible';
  box.setAttribute('role', error ? 'alert' : 'status');
  clearTimeout(feedback.timeout);
  feedback.timeout = setTimeout(() => {
    box.className = '';
  }, 6000);
}
function route() {
  const requested = location.hash.slice(1) || 'beranda';
  state.page = ['beranda', 'mahasiswa', 'profil', 'timeline', 'tugas', 'bimbingan', 'revisi', 'dokumen', 'modul', 'sempro', 'pengumuman', 'notifikasi', 'pengaturan', 'lainnya'].includes(requested) ? requested : 'beranda';
  if (admin() && ['profil', 'tugas'].includes(state.page)) {
    state.page = 'timeline';
  }
  if (!admin() && state.page === 'mahasiswa') {
    state.page = 'profil';
  }
  if (state.data) {
    render();
  }
}
async function refresh() {
  app.setAttribute('aria-busy', 'true');
  try {
    const data = await loadData(state.userId);
    const profile = data.profiles.find(p => p.id === state.userId && p.active);
    if (!profile) {
      state.data = null;
      renderLogin('Akun belum aktif. Hubungi pembimbing untuk mengatur profil.');
      throw new Error('Akun belum aktif. Hubungi pembimbing untuk mengatur profil.');
    }
    state.data = data;
    if (!data.programs.length) {
      throw new Error('Program belum disiapkan oleh admin.');
    }
    if (!demoMode) {
      const {
        data: notes,
        error
      } = await (await getClient()).from('sempro_notes').select('*');
      if (error) {
        throw error;
      }
      data.sempro_sessions.forEach(s => {
        s.examiner_notes = notes.find(n => n.id === s.id)?.examiner_notes;
      });
    }
    route();
  } finally {
    app.removeAttribute('aria-busy');
  }
}
async function save(action, payload, close = true) {
  await mutate(action, payload, state.userId);
  if (close) {
    dialog.close();
  }
  try {
    await refresh();
    feedback('Perubahan tersimpan.');
  } catch (error) {
    feedback(`Perubahan tersimpan, tetapi data terbaru belum termuat: ${error.message}. Gunakan Muat ulang.`, true);
  }
}
function confirmDialog(title, text, action, id) {
  showDialog({
    title,
    body: h('div', {}, h('p', {}, text), h('div', {
      class: 'actions'
    }, button('Batal', 'close-dialog'), button('Konfirmasi', action, id, 'primary')))
  });
}
document.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]');
  if (!target) {
    return;
  }
  const action = target.dataset.action,
    id = target.dataset.id;
  if (state.busy) {
    return;
  }
  try {
    if (action === 'close-dialog') {
      dialog.close();
      return;
    }
    if (action === 'theme') {
      const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = theme;
      localStorage.setItem('thesiscamp-theme', theme);
      return;
    }
    if (action === 'logout') {
      await logout();
      state.userId = null;
      state.data = null;
      state.student = '';
      state.status = '';
      dialog.close();
      renderLogin();
      return;
    }
    if (action === 'demo-login') {
      if (!demoMode) {
        throw new Error('Demo tidak diizinkan.');
      }
      state.userId = id;
      sessionStorage.setItem('thesiscamp-demo-user', id);
      await refresh();
      return;
    }
    if (action === 'refresh') {
      await refresh();
      feedback('Data terbaru sudah dimuat.');
      return;
    }
    if (action === 'student-detail') {
      state.student = id;
      location.hash = '#mahasiswa';
      if (state.page === 'mahasiswa') {
        render();
      }
      return;
    }
    if (action === 'assignment') {
      showDialog(assignmentDialog(id));
      return;
    }
    if (action === 'approve-title') {
      confirmDialog('ACC judul penelitian', 'Judul terpilih akan disetujui; alternatif lain menjadi riwayat.', 'confirm-title', id);
      return;
    }
    if (action === 'publish-score') {
      confirmDialog('Publikasikan nilai', 'Nilai dan komentar akan terlihat oleh pemiliknya. Nilai yang dipublikasikan dikunci.', 'confirm-score', id);
      return;
    }
    if (['confirm-title', 'confirm-score', 'notification'].includes(action)) {
      state.busy = true;
      target.disabled = true;
      await save(action === 'confirm-title' ? 'approve_title' : action === 'confirm-score' ? 'publish_score' : action, action === 'confirm-score' ? {
        session_id: id
      } : {
        id
      });
      return;
    }
    showDialog(formDialog(action, id));
  } catch (error) {
    feedback(error.message || 'Operasi gagal. Periksa koneksi dan coba kembali.', true);
  } finally {
    state.busy = false;
    if (target.isConnected) {
      target.disabled = false;
    }
  }
});
document.addEventListener('input', event => {
  if (!event.target.closest('[data-form="score"]')) {
    return;
  }
  const form = event.target.form;
  try {
    const r = scoreResult(Array.from({
      length: 6
    }, (_, i) => form.elements[`score${i}`].value));
    document.getElementById('score-preview').textContent = `${r.total.toFixed(1)} — ${r.decision}`;
  } catch {
    document.getElementById('score-preview').textContent = 'Lengkapi enam nilai antara 0–100.';
  }
});
document.addEventListener('submit', async event => {
  const form = event.target.closest('[data-form]');
  if (!form) {
    return;
  }
  event.preventDefault();
  if (state.busy) {
    return;
  }
  const p = Object.fromEntries(new FormData(form));
  let action = form.dataset.form;
  const id = form.dataset.id;
  if (action === 'filter') {
    state.student = p.student || '';
    state.status = p.status || '';
    render();
    return;
  }
  state.busy = true;
  const controls = [...form.querySelectorAll('button')];
  controls.forEach(b => {
    b.disabled = true;
  });
  form.setAttribute('aria-busy', 'true');
  const errorBox = form.querySelector('.form-error');
  if (errorBox) {
    errorBox.textContent = '';
  }
  try {
    if (action === 'login') {
      state.userId = await login(p.email, p.password);
      await refresh();
      return;
    }
    if (action === 'reset-password') {
      await resetPassword(p.email);
      dialog.close();
      feedback('Siapkan email pemulihan. Jika akun terdaftar, tautan akan dikirim.');
      return;
    }
    if (action === 'update-password') {
      if (!recovery) {
        throw new Error('Gunakan tautan pemulihan dari email.');
      }
      await updatePassword(p.password);
      recovery = false;
      dialog.close();
      feedback('Sandi diperbarui.');
      return;
    }
    p.id = id || null;
    if (action === 'assignment') {
      action = event.submitter?.value === 'draft' ? 'draft' : 'submit';
      if (p.url && !httpsUrl(p.url)) {
        throw new Error('Tautan harus menggunakan HTTPS tanpa kredensial.');
      }
      if (action === 'submit' && (!httpsUrl(p.url) || !p.note.trim())) {
        throw new Error('Isi tautan HTTPS dan keterangan pengumpulan.');
      }
    }
    if (action === 'review' && p.decision === 'perlu_revisi' && !p.note.trim()) {
      throw new Error('Catatan revisi wajib diisi.');
    }
    if (action === 'title') {
      p.enrollment_id = id;
      p.titles = [1, 2, 3].map(i => ({
        title: p[`title${i}`],
        rationale: p[`rationale${i}`]
      }));
    }
    if (action === 'research' || action === 'session') {
      p.enrollment_id = id;
    }
    if (action === 'guidance' || action === 'document') {
      p.enrollment_id ||= form.dataset.enrollment;
    }
    if (action === 'module') {
      p.active = p.active === 'on';
      p.visible_to_students = p.visible_to_students === 'on';
    }
    if (action === 'access') {
      p.active = p.active === 'on';
    }
    if (action === 'task') {
      p.active = p.active === 'on';
      p.day_start = Number(p.day_start);
      p.day_due = Number(p.day_due);
      if (p.day_due < p.day_start) {
        throw new Error('Hari tenggat tidak boleh sebelum hari mulai.');
      }
    }
    if (action === 'settings') {
      p.closed = p.closed === 'on';
    }
    if (action === 'score') {
      p.session_id = id;
      p.scores = Array.from({
        length: 6
      }, (_, i) => Number(p[`score${i}`]));
      scoreResult(p.scores);
    }
    if (['document', 'module'].includes(action) && p.url && !httpsUrl(p.url)) {
      throw new Error('Gunakan tautan HTTPS yang valid.');
    }
    for (const key of ['scheduled_at', 'preferred_time', 'due_at']) {
      if (p[key]) {
        p[key] = `${p[key]}:00+07:00`;
      }
    }
    await save(action, p);
  } catch (error) {
    const text = error.message || 'Operasi gagal. Periksa koneksi lalu coba kembali.';
    if (errorBox) {
      errorBox.textContent = text;
    }
    feedback(text, true);
  } finally {
    state.busy = false;
    form.removeAttribute('aria-busy');
    controls.forEach(b => {
      b.disabled = false;
    });
  }
});
window.addEventListener('hashchange', () => {
  if (!state.data || location.hash.slice(1) === state.page) {
    return;
  }
  if (location.hash === '#content') {
    document.getElementById('content')?.focus();
    return;
  }
  dialog.close();
  route();
  document.getElementById('content')?.focus();
});
window.addEventListener('storage', event => {
  if (demoMode && event.key === 'thesiscamp-demo-v1' && state.userId) {
    refresh().catch(e => feedback(e.message, true));
  }
});
window.addEventListener('thesiscamp-recovery', () => {
  recovery = true;
  showDialog(formDialog('update-password', ''));
});
async function boot() {
  try {
    state.userId = await currentUser();
    if (state.userId) {
      await refresh();
    } else {
      renderLogin();
    }
    if (!demoMode) {
      const {
        config
      } = await import('./config.js');
      if (config.supabaseUrl && config.supabaseKey) {
        (await getClient()).auth.onAuthStateChange((event, session) => {
          if (event === 'PASSWORD_RECOVERY') {
            recovery = true;
            showDialog(formDialog('update-password', ''));
          }
          if (event === 'SIGNED_OUT') {
            state.data = null;
            state.userId = null;
            dialog.close();
            renderLogin();
          }
          if (session) {
            state.userId = session.user.id;
          }
        });
        if (recoverySession) {
          recovery = true;
          showDialog(formDialog('update-password', ''));
        }
      }
    }
  } catch (error) {
    renderLogin(error.message);
  }
}
await boot();
