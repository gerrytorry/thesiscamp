import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const roleName = { admin: 'Masuk sebagai pembimbing', a: 'Masuk sebagai mahasiswa A', b: 'Masuk sebagai mahasiswa B' };
async function login(page, role) {
  await page.goto('/thesiscamp/?demo=1');
  await page.getByRole('button', { name: roleName[role], exact: true }).click();
  await expect(page.getByRole('heading', { name: role === 'admin' ? 'Setiap langkah, lebih terarah.' : `Halo, Mahasiswa ${role.toUpperCase()}.` })).toBeVisible();
}
async function switchRole(page, role) {
  await page.getByRole('button', { name: 'Keluar', exact: true }).click();
  await page.getByRole('button', { name: roleName[role], exact: true }).click();
}
async function openFirstTask(page) {
  await page.goto('/thesiscamp/?demo=1#tugas');
  await page.getByRole('button', { name: 'Buka tugas', exact: true }).first().click();
}
async function capture(page, path) {
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  await page.screenshot({ path, fullPage: true });
}
test('A02/A03/E04: login wajib, tidak ada pendaftaran, subfolder tanpa demo otomatis', async ({ page }) => {
  await page.goto('/thesiscamp/');
  await expect(page.getByRole('button', { name: 'Masuk', exact: true })).toBeVisible();
  await expect(page.getByText('DEMO LOKAL', { exact: true })).toHaveCount(0);
  await page.goto('/thesiscamp/#tugas');
  await expect(page.getByRole('button', { name: 'Masuk', exact: true })).toBeVisible();
  await expect(page.locator('a,button').filter({ hasText: /Daftar|Registrasi/ })).toHaveCount(0);
  await page.getByLabel('Email', { exact: true }).fill('test@example.org');
  await page.getByLabel('Sandi', { exact: true }).fill('test-password');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Supabase belum dikonfigurasi');
});
test('B01: pengajuan tiga judul dan ACC konsisten', async ({ page }) => {
  await login(page, 'a');
  await page.goto('/thesiscamp/?demo=1#profil');
  await page.getByRole('button', { name: 'Ajukan tiga judul' }).click();
  for (let i = 1; i <= 3; i++) {
    await page.getByLabel(`Alternatif ${i}`, { exact: true }).fill(`Analisis sistem teknik ${i}`);
    await page.getByLabel(`Alasan dan masalah ${i}`, { exact: true }).fill(`Masalah penelitian ${i}`);
  }
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'admin');
  await page.goto('/thesiscamp/?demo=1#mahasiswa');
  await page.getByRole('button', { name: 'ACC judul', exact: true }).first().click();
  await page.getByRole('button', { name: 'Konfirmasi', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'a');
  await page.goto('/thesiscamp/?demo=1#beranda');
  await expect(page.getByText('Analisis sistem teknik 3', { exact: true })).toBeVisible();
});
test('B02/B03/B04/B05/B06/E05: versi, validasi, revisi, ACC, reopen dan teks aman', async ({ page }) => {
  await login(page, 'a'); await openFirstTask(page);
  await page.getByLabel('Tautan dokumen HTTPS').fill('http://example.org');
  await page.getByLabel('Keterangan / catatan perubahan').fill('<img src=x onerror="window.hacked=true">');
  await page.getByRole('button', { name: 'Kirim untuk review' }).click();
  await expect(page.locator('form[data-form="assignment"] .form-error')).toContainText('HTTPS');
  await page.getByLabel('Tautan dokumen HTTPS').fill('https://example.org/proposal');
  await page.getByRole('button', { name: 'Kirim untuk review' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'admin'); await page.goto('/thesiscamp/?demo=1#revisi');
  await page.getByRole('button', { name: 'Tinjau', exact: true }).first().click();
  await expect(page.getByRole('dialog').getByText('<img src=x onerror="window.hacked=true">', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.hacked)).toBeUndefined();
  await page.getByLabel('Catatan pembimbing', { exact: true }).fill('Perbaiki metode');
  await page.getByRole('button', { name: 'Konfirmasi review' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'a'); await openFirstTask(page);
  await expect(page.getByText('Perbaiki metode', { exact: true })).toBeVisible();
  await page.getByLabel('Tautan dokumen HTTPS').fill('https://example.org/v2');
  await page.getByLabel('Keterangan / catatan perubahan').fill('Metode diperbaiki');
  await page.getByRole('button', { name: 'Kirim untuk review' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'admin'); await page.goto('/thesiscamp/?demo=1#revisi');
  await page.getByRole('button', { name: 'Tinjau', exact: true }).click();
  await expect(page.getByText(/Versi 2 ·/)).toBeVisible();
  await page.getByLabel('Keputusan').selectOption('disetujui');
  await page.getByRole('button', { name: 'Konfirmasi review' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goto('/thesiscamp/?demo=1#beranda');
  await expect(page.getByText('8%', { exact: true })).toBeVisible();
  await page.goto('/thesiscamp/?demo=1#timeline');
  await page.getByRole('button', { name: 'Tinjau', exact: true }).first().click();
  await page.getByRole('button', { name: 'Buka ulang ACC' }).click();
  await page.getByLabel('Alasan membuka ulang').fill('Perjelas batasan');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goto('/thesiscamp/?demo=1#beranda');
  await expect(page.getByText('8%', { exact: true })).toHaveCount(0);
});
test('C03/C04/C05: bimbingan, pengumuman individu, modul tanpa link', async ({ page }) => {
  await login(page, 'a'); await page.goto('/thesiscamp/?demo=1#bimbingan');
  await page.getByRole('button', { name: 'Ajukan bimbingan' }).click();
  await page.getByLabel('Topik bimbingan').fill('Diskusi sampling');
  await page.getByLabel('Usulan waktu (WIB)').fill('2026-12-22T14:00');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'admin'); await page.goto('/thesiscamp/?demo=1#bimbingan');
  await page.getByRole('button', { name: 'Jadwalkan & catat' }).click();
  await page.getByLabel('Jadwal (WIB)', { exact: true }).fill('2026-12-22T15:00');
  await page.getByLabel('Status', { exact: true }).selectOption('scheduled');
  await page.getByLabel('Catatan pembimbing').fill('Siapkan daftar responden');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goto('/thesiscamp/?demo=1#pengumuman');
  await page.getByRole('button', { name: 'Buat pengumuman' }).click();
  await page.getByLabel('Mahasiswa').selectOption('enrollment-a');
  await page.getByLabel('Judul', { exact: true }).fill('Khusus A');
  await page.getByLabel('Isi pengumuman').fill('Pertemuan tambahan');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'b'); await page.goto('/thesiscamp/?demo=1#pengumuman');
  await expect(page.getByText('Khusus A', { exact: true })).toHaveCount(0);
  await page.goto('/thesiscamp/?demo=1#modul');
  await expect(page.getByRole('link', { name: 'Buka modul' })).toHaveCount(0);
  await switchRole(page, 'a'); await page.goto('/thesiscamp/?demo=1#bimbingan');
  await expect(page.getByText('Siapkan daftar responden', { exact: true })).toBeVisible();
});
test('D01/D03: nilai 0, draft, publikasi dan isolasi', async ({ page }) => {
  await login(page, 'admin'); await page.goto('/thesiscamp/?demo=1#sempro');
  await page.getByRole('button', { name: 'Atur jadwal & pertanyaan' }).first().click();
  await page.getByLabel('Jadwal (WIB)', { exact: true }).fill('2026-12-30T13:00');
  await page.getByLabel('Pertanyaan / catatan privat penguji').fill('Pertanyaan privat');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Isi rubrik penilaian' }).click();
  for (let i = 0; i < 6; i++) await page.locator(`[name=score${i}]`).fill(i === 0 ? '0' : '100');
  await expect(page.locator('#score-preview')).toContainText('85.0');
  await page.getByLabel('Komentar dan revisi akhir').fill('Catatan hasil simulasi');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Edit draft nilai' }).click();
  await expect(page.locator('[name=score0]')).toHaveValue('0');
  await page.getByRole('button', { name: 'Batal', exact: true }).click();
  await switchRole(page, 'a'); await page.goto('/thesiscamp/?demo=1#sempro');
  await expect(page.getByText('Catatan hasil simulasi', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Pertanyaan privat', { exact: false })).toHaveCount(0);
  await switchRole(page, 'admin'); await page.goto('/thesiscamp/?demo=1#sempro');
  await page.getByRole('button', { name: 'Publikasikan nilai' }).click();
  await page.getByRole('button', { name: 'Konfirmasi', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'a'); await page.goto('/thesiscamp/?demo=1#sempro');
  await expect(page.getByText('Catatan hasil simulasi', { exact: true })).toBeVisible();
  await switchRole(page, 'b'); await page.goto('/thesiscamp/?demo=1#sempro');
  await expect(page.getByText('Catatan hasil simulasi', { exact: true })).toHaveCount(0);
});
test('E01/E02/E04: semua halaman, empat viewport, dark/light, screenshot', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await login(page, 'admin');
  await mkdir('docs/screenshots', { recursive: true });
  for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    for (const route of ['beranda', 'mahasiswa', 'timeline', 'bimbingan', 'revisi', 'dokumen', 'modul', 'sempro', 'pengumuman', 'notifikasi', 'pengaturan', 'lainnya']) {
      await page.goto(`/thesiscamp/?demo=1#${route}`);
      await expect(page.locator('main#content')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} at ${width}`).toBe(true);
    }
    await page.goto('/thesiscamp/?demo=1#beranda');
    if ([360, 1366].includes(width)) await capture(page, `docs/screenshots/admin-${width}.png`);
  }
  await page.getByRole('button', { name: 'Ganti tema terang atau gelap' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await capture(page, 'docs/screenshots/admin-dark-1366.png');
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await switchRole(page, 'a');
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('button', { name: 'Ganti tema terang atau gelap' }).click();
  await page.goto('/thesiscamp/?demo=1#beranda');
  await capture(page, 'docs/screenshots/student-360.png');
  await page.getByRole('navigation', { name: 'Navigasi mobile' }).getByRole('link', { name: 'Tugas' }).click();
  await page.getByRole('button', { name: 'Buka tugas', exact: true }).first().click();
  await capture(page, 'docs/screenshots/submission-360.png');
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).not.toBeVisible();
  expect(errors).toEqual([]);
});

test('Pengaturan, template, dokumen, modul dan notifikasi melakukan mutasi nyata di demo', async ({ page }) => {
  await login(page, 'admin'); await page.goto('/thesiscamp/?demo=1#pengaturan');
  await page.getByRole('button', { name: 'Edit pengaturan' }).click();
  await page.getByLabel('Tanggal mulai (WIB)').fill('2026-12-01');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByText('Program selesai', { exact: true })).toBeVisible();
  await page.goto('/thesiscamp/?demo=1#timeline');
  await page.getByRole('button', { name: 'Tambah target' }).click();
  await page.getByLabel('Judul target').fill('Latihan metodologi');
  await page.getByLabel('Hari mulai').fill('7');
  await page.getByLabel('Hari tenggat').fill('8');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.goto('/thesiscamp/?demo=1#beranda');
  await expect(page.getByText('0 dari 14 target ACC', { exact: true })).toHaveCount(2);
  await page.goto('/thesiscamp/?demo=1#modul');
  await page.getByRole('button', { name: 'Kelola modul' }).first().click();
  await page.getByLabel('Tautan HTTPS (kosong = belum tersedia)').fill('https://example.org/module.pdf');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'a'); await page.goto('/thesiscamp/?demo=1#modul');
  await expect(page.getByRole('link', { name: 'Buka modul' })).toHaveAttribute('rel', 'noopener noreferrer');
  await page.goto('/thesiscamp/?demo=1#dokumen');
  await page.getByRole('button', { name: 'Tambah dokumen' }).click();
  await page.getByLabel('Judul dokumen').fill('Naskah BAB I');
  await page.getByLabel('Tautan HTTPS', { exact: true }).fill('https://example.org/bab1');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Naskah BAB I' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit dokumen', exact: true }).click();
  await page.getByLabel('Tautan HTTPS', { exact: true }).fill('https://example.org/bab1-koreksi');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('link', { name: 'Buka dokumen' })).toHaveAttribute('href', 'https://example.org/bab1-koreksi');
  await page.goto('/thesiscamp/?demo=1#tugas');
  await page.getByRole('button', { name: 'Buka tugas', exact: true }).first().click();
  await page.getByLabel('Tautan dokumen HTTPS').fill('https://example.org/bab1');
  await page.getByLabel('Keterangan / catatan perubahan').fill('Dokumen awal');
  await page.getByRole('button', { name: 'Kirim untuk review' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await switchRole(page, 'admin'); await page.goto('/thesiscamp/?demo=1#notifikasi');
  await page.getByRole('button', { name: 'Tandai dibaca' }).first().click();
  await expect(page.getByText('Dibaca', { exact: true })).toBeVisible();
});

test('Demo ditolak pada hostname produksi meski query demo=1', async ({ page }) => {
  await page.route('http://production.invalid/**', async route => {
    const url = new URL(route.request().url());
    const response = await page.request.get(`http://127.0.0.1:4173${url.pathname}${url.search}`);
    await route.fulfill({ response });
  });
  await page.goto('http://production.invalid/thesiscamp/?demo=1');
  await expect(page.getByRole('button', { name: 'Masuk', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Masuk sebagai pembimbing' })).toHaveCount(0);
  await expect(page.getByText('DEMO LOKAL', { exact: true })).toHaveCount(0);
});

test('E02: keyboard, skip link, fokus dialog, Escape dan reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await login(page, 'a');
  await page.goto('/thesiscamp/?demo=1#beranda');
  await expect(page.locator('main#content')).toBeVisible();
  await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); });
  await page.keyboard.press('Tab');
  await expect(page.locator('a.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#content')).toBeFocused();
  await openFirstTask(page);
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
