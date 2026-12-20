# AGENTS.md — ThesisCamp
Baca PRD.md, DATABASE.md, TEST_PLAN.md terlebih dahulu. PRD adalah sumber spesifikasi. Jika bertentangan, tanyakan pemilik atau pilih alternatif aman dan dokumentasikan.

## Implementasi
- Bangun frontend responsive HTML/CSS/Vanilla JS (ES modules diperbolehkan). Jangan menambah framework/bundler untuk aplikasi produksi. Library Supabase JS diperbolehkan; pin versi stabil setelah memeriksa dokumentasi resmi.
- Pisahkan UI, auth, data access, state, utilitas evaluasi dan validasi. Gunakan relative paths, routing hash atau navigasi internal yang bekerja di subfolder /thesiscamp/ tanpa konfigurasi rewrite.
- Struktur usulan: index.html, assets/css/app.css, assets/js/{main,auth,api,ui,utils,config}.js, supabase/migrations/, README.md, tests/. Folder uji lokal dapat memakai Playwright sebagai dev dependency tetapi frontend tidak perlu build.
- Buat mode demo lokal yang eksplisit dan terisolasi bila kredensial belum ada; label DEMO dan jangan menganggap localStorage sebagai penyimpanan bersama. Mode demo tidak pernah aktif pada deployment produksi.
- Gunakan elemen HTML semantik, navigasi keyboard, dialog berlabel, error/success feedback, fokus, tampilan mobile. Seluruh aksi penting nyata; jangan menambahkan tombol mati.
- Seluruh copy UI dalam Indonesia kecuali nama produk atau istilah teknis yang diperlukan. Jangan menduplikasi teks dekoratif. Light/dark mode konsisten.
- Status, akses, dan review harus divalidasi di database/RPC, bukan hanya JS. Jangan gunakan service-role key di frontend, jangan simpan password, jangan embed kredensial pengguna. Hanya URL dan public publishable/anon key Supabase yang cocok untuk frontend dengan RLS aktif.
- Jangan membuat pendaftaran publik. Buat 3 akun melalui proses admin. Jangan log data sensitif; jangan publish nama/akun/dokumen peserta di repo publik atau seed produksi.
- Render input pengguna sebagai teks (textContent), validasi URL HTTPS, hindari innerHTML untuk konten tak dipercaya. External links rel=noopener noreferrer. Periksa akses dokumen Drive.
- Periksa auth, RLS, mutasi, audit trail, dan validasi peran menggunakan tiga sesi berbeda. Gunakan test database atau mock eksplisit; jangan mengubah produksi tanpa persetujuan.
- Gunakan CSS mobile-first, tidak ada scroll horizontal pada 360px, chart/skeleton responsif. Verifikasi desktop dan mobile dengan Playwright/screenshots jika tersedia.
- Ikuti tahapan: 1 UI shell + fixture demo; 2 database/auth + RLS; 3 fungsi utama; 4 audit, penilaian, modul; 5 tes dan README; 6 deployment hanya setelah persetujuan.
- Jangan menimpa website utama lhick.my.id; tanyakan jalur folder atau subdomain sebelum unggah. Jangan melakukan deploy atau tindakan eksternal tanpa instruksi.
- Laporkan hasil nyata, tes yang dijalankan, kekurangan, dan konfigurasi yang masih perlu diselesaikan. Jangan mengklaim production-ready tanpa validasi.
