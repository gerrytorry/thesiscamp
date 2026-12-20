# ThesisCamp

Aplikasi simulasi seminar proposal 10 hari, fokus BAB I–III. HTML/CSS/Vanilla JS tanpa build produksi, backend Supabase Auth/PostgreSQL, dokumen berupa tautan HTTPS ke Google Drive.

**Status: tersedia untuk pengujian lokal; belum diverifikasi pada Supabase nyata atau HP fisik, belum di-deploy.** Lihat [laporan tes](docs/TEST_REPORT.md). Konfigurasi dan uji integrasi wajib diselesaikan sebelum digunakan bersama.

## Menjalankan lokal

Memerlukan Node.js 22+ untuk tooling pengembangan:

```powershell
cd "<lokasi proyek>\outputs\ThesisCamp"
npm ci
npm start
```

Buka `http://127.0.0.1:4173/thesiscamp/`. Demo eksplisit: `http://127.0.0.1:4173/thesiscamp/?demo=1`. Pilih pembimbing atau mahasiswa generik, gunakan Keluar untuk berganti peran. Server HTTP statis lain juga dapat digunakan; jangan buka melalui `file://`.

Demo hanya aktif pada localhost/127.0.0.1/[::1] DAN query demo=1. Query tersebut tidak mengaktifkan demo di hosting. Fixture disimpan di localStorage `thesiscamp-demo-v1`, sesi per tab di sessionStorage. Ini bukan autentikasi atau penyimpanan bersama. Data lokal dapat diperiksa pemilik browser: jangan masukkan data pribadi. Untuk mengulang demo, hapus key tersebut melalui DevTools → Application → Local Storage.

Frontend produksi hanya membutuhkan index.html dan assets/, tanpa npm/node_modules/build.

## Setup Supabase khusus

1. Buat proyek Supabase khusus ThesisCamp; gunakan proyek TEST dahulu.
2. Jalankan satu kali secara berurutan melalui SQL Editor:
   - supabase/migrations/001_schema.sql
   - supabase/migrations/002_actions.sql
   - supabase/migrations/003_templates.sql
3. Seed hanya membuat satu cohort, 13 target, dan lima metadata modul tanpa URL. Tanggal mulai kosong. Tidak ada akun, nama, atau dokumen peserta dalam seed produksi.
4. Authentication → konfigurasi sign-in: nonaktifkan **Allow new users to sign up/public signup**, termasuk pada API. Menghilangkan tombol registrasi saja tidak cukup.
5. Buat tiga akun melalui Dashboard → Authentication → Users → Add user/invitation: satu pembimbing dan dua mahasiswa, memakai email yang ditentukan pemilik. Jangan menaruh password di kode/SQL/ZIP/chat. Undangan dan pemulihan memerlukan pengiriman email/SMTP yang berfungsi.
6. Salin supabase/setup-accounts.example.sql ke SQL Editor. Ganti tiga UUID placeholder dengan auth.users.id yang terverifikasi dan isi nama tampilan. Skrip menolak UUID placeholder identik; menghubungkan profile, enrollment, dan 13 assignment per mahasiswa. Jangan commit salinan berisi identitas pribadi ke repository publik.
7. Edit assets/js/config.js, hanya isi Project URL dan PUBLIC publishable key (atau legacy anon key):

```javascript
export const config = Object.freeze({
  supabaseUrl: 'https://PROJECT_REF.supabase.co',
  supabaseKey: 'PUBLIC_PUBLISHABLE_OR_ANON_KEY',
  sdkUrl: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm',
});
```

Jangan memasukkan secret/service-role key. RLS diaktifkan pada seluruh tabel dan direct write authenticated/anon dicabut. Pastikan Data API mengekspos public (bukan private).

8. Auth → URL Configuration: Site URL dan Redirect URLs harus sesuai URL lokal/final yang tepat. Contoh lokal pemulihan: http://127.0.0.1:4173/thesiscamp/index.html. Contoh final usulan: https://lhick.my.id/thesiscamp/index.html, hanya setelah lokasi disetujui. Jangan izinkan domain sembarang. Event PASSWORD_RECOVERY dari Supabase membuka dialog sandi baru; sandi diubah melalui Auth SDK.
9. Login admin → Pengaturan: isi tanggal mulai. Semua hari/tenggat dihitung dalam WIB, durasi 10 hari inklusif. Mengubah tanggal menghitung ulang seluruh tenggat; override individu perlu diterapkan kembali. Admin bisa menutup/membuka program dan menonaktifkan akses mahasiswa. Role tidak dapat diubah di UI.
10. Pasang URL modul PDF nyata melalui Modul belajar → Kelola modul. Modul tanpa URL tidak terlihat oleh mahasiswa. Bank pertanyaan awalnya privat. Periksa izin Google Drive menggunakan akun yang dituju; URL HTTPS bukan bukti bahwa dokumen bisa dibaca.

MVP mendukung satu cohort. Untuk cohort baru, gunakan proyek terpisah atau migrasi terkontrol, jangan hapus riwayat cohort lama.

## Alur pemakaian

- Mahasiswa mengajukan tiga alternatif judul beserta alasan. Pengajuan ulang menggantikan alternatif pending menjadi riwayat. Judul ACC tetap berlaku sampai admin menyetujui penggantinya. Admin bisa ACC/minta revisi judul.
- Tugas: draft → kirim link+keterangan → review admin → revisi/kirim versi baru atau ACC. Versi dan catatan lama tetap tersimpan. Duplicate submit dan stale review ditolak database. Untuk target revisi yang sudah baik, ACC dengan catatan “tidak memerlukan revisi tambahan”.
- Buka ulang ACC memerlukan alasan yang tercatat pada audit dan notifikasi. Progres hanya target aktif yang ACC/seluruh target aktif. Menambah/menonaktifkan target mengubah denominator tanpa menghapus riwayat.
- Hari ke-11 menampilkan selesai, tetapi review tetap diizinkan sampai admin menutup program. Jam Supabase berasal dari server_now() saat refresh; demo memakai jam perangkat. Klik Muat ulang untuk memperbarui data/hari/overdue. Tidak ada klaim realtime.
- Bimbingan menyimpan usulan waktu, jadwal, catatan, status. Pengumuman semua/individu dan notifikasi pribadi tersedia. Dokumen tetap di Drive, aplikasi hanya menyimpan link.
- Rubrik: enam aspek berbobot 15/15/20/25/15/10. Total dibulatkan satu desimal; keputusan memakai total yang sama. Draft dan pertanyaan penguji privat. Nilai dipublikasikan hanya kepada pemilik dan dikunci; koreksi luar biasa memerlukan proses admin terkontrol dengan audit, bukan direct write frontend.

## Struktur dan penyesuaian rancangan

- index.html; assets/css/app.css; assets/js/main.js (controller/routing), ui.js (DOM), state.js, auth.js, api.js, utils.js, config.js.
- demo.js/templates.js: fixture lokal yang dimuat dinamis hanya dalam demo.
- supabase/migrations/: schema/RLS, command RPC, seed netral.
- tests/: utilitas, SQL/RLS, browser dan mock jaringan; playwright.config.js.
- docs/: laporan dan screenshot.

Spesifikasi asli tetap disertakan. Catatan penguji dipisah ke sempro_notes agar tidak bocor melalui SELECT sesi. Enam nilai disimpan sebagai array numerik dengan constraint panjang, rentang dan rumus total. Command app_action(p_action,p_data) menjalankan submit/review/reopen/approve_title/publish_score dan aksi lain melalui whitelist, role/ownership, row locks, notifikasi dan audit dalam transaksi yang sama. Helper berada di private dengan search_path terkunci. Tidak ada SQL dinamis dari payload pengguna.

## Pengujian

```powershell
npm test
npm run test:ui
```

Tes SQL memakai migrasi yang sama pada PostgreSQL embedded PGlite, role anon/authenticated dan tiga identitas melalui stub auth.uid(). Ini menguji SQL/RLS nyata secara lokal; bukan JWT, PostgREST, SMTP atau Supabase Auth nyata. Tes browser memakai Chrome terpasang melalui Playwright channel chrome; sesuaikan channel atau instal browser pengujian bila perlu. Fixture demo dan mock SDK jaringan diberi label eksplisit dalam tes.

[Laporan lengkap](docs/TEST_REPORT.md) memetakan seluruh ID TEST_PLAN. Screenshot ada di docs/screenshots/. Sebelum dipakai bersama, uji A01–A06 dengan tiga akun Auth nyata, termasuk direct REST/RPC menggunakan token masing-masing, UUID mahasiswa lain, perubahan role/ACC/nilai, draft dan modul privat. Uji B05 dari dua perangkat, C06 izin Drive, email pemulihan nyata dan minimal satu HP fisik. Hasil mock tidak boleh dianggap hasil produksi.

## Backup

Sebelum perubahan, gunakan backup Supabase yang tersedia sesuai paket atau supabase db dump melalui koneksi admin aman. Simpan dump terenkripsi di lokasi privat di luar hosting/repo. Jangan menyimpan password/koneksi di skrip. Backup schema, data, audit dan konfigurasi Auth sesuai dokumentasi Supabase; pemilik Drive membackup dokumennya. Uji restore ke proyek test terpisah dan ulangi RLS. Jangan mengulang seed dengan menghapus data produksi.

## Deployment: menunggu persetujuan

Jalur /thesiscamp/ masih usulan. Konfirmasi lokasi dan hasil uji dengan pemilik sebelum upload. Jangan menimpa website utama lhick.my.id.

Setelah persetujuan, unggah hanya index.html dan assets/ ke direktori terpisah yang disetujui. Jangan unggah tests, node_modules, SQL, backup, dokumen spesifikasi atau laporan. demo.js dan templates.js dapat tidak disertakan pada paket hosting karena tidak dimuat saat demo tidak aktif. Relative paths + hash routing tidak memerlukan rewrite. Pastikan HTTPS, MIME JS benar, Auth redirect cocok, header keamanan mengizinkan SDK jsDelivr dan domain Supabase. Google Fonts opsional, ada fallback system font.

Setelah izin upload, uji login/logout tiga akun, review lintas perangkat, isolasi data, reset sandi, mobile, tema, aset subfolder dan root website tetap utuh. Jangan menyebut production-ready sebelum verifikasi tersebut.

## Referensi resmi

- [Instalasi SDK via CDN](https://supabase.com/docs/reference/javascript/installing)
- [Login email/sandi](https://supabase.com/docs/reference/javascript/auth-signinwithpassword)
- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [API keys](https://supabase.com/docs/guides/api/api-keys)
- [Pemulihan sandi](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail)

SDK dipin 2.120.1, diperiksa melalui registry npm. Upgrade perlu ditinjau dan diuji terpisah.
