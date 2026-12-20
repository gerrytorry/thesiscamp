# Laporan pengujian ThesisCamp

Pengujian dilakukan lokal pada 20 Desember 2026, Windows, Node.js 24.21.0, Chrome melalui Playwright 1.66.1, PostgreSQL embedded PGlite 0.6.3. Tidak ada koneksi database produksi, deployment, atau perubahan website utama.

## Lingkup bukti

- `npm test`: utilitas dan SQL migrasi asli, RLS dengan role anon/authenticated serta tiga identitas melalui stub auth.uid(). Log: [test-unit-database.txt](test-unit-database.txt).
- `npm run test:ui`: browser dengan demo lokal terisolasi; satu tes menggunakan mock SDK eksplisit untuk kegagalan jaringan. Log: [test-browser.txt](test-browser.txt).
- Sintaks seluruh sembilan modul JS diperiksa menggunakan node --check.
- Lima dokumen spesifikasi asli diperiksa hash-nya dan identik dengan ZIP. README diganti panduan aplikasi, bukan spesifikasi produk.
- Source frontend diperiksa: tidak ada innerHTML, kredensial terisi, password peserta, secret/service-role key, atau fixture yang aktif pada hostname produksi. Metadata fixture memakai identitas generik.
- Pemformatan source memakai parser yang sudah tersedia pada tooling Playwright, dengan perbandingan AST untuk memastikan pemformatan tidak mengubah logika (penambahan block braces saja).

Status PASS di bawah berarti bukti LOKAL pada lingkup yang tertulis. Kolom integrasi tidak menyatakan hasil pengujian Supabase nyata. Belum memenuhi keseluruhan kriteria production-ready PRD sampai tes integrasi/real-device selesai.

## Pemetaan TEST_PLAN

| ID | Status lokal | Bukti / batasan | Supabase/hosting nyata |
|---|---|---|---|
| A01 | PASS | Berganti tiga peran demo dan logout melalui browser; bukan autentikasi Auth nyata | NOT RUN: proyek/akun belum tersedia |
| A02 | PASS | Hash route tanpa sesi tetap login; role anon ditolak membaca tabel dan RPC lokal | NOT RUN |
| A03 | PASS | Tidak ada UI registrasi; anon tidak dapat memanggil RPC app | NOT RUN: public signup harus dimatikan di dashboard dan diuji API |
| A04 | PASS | RLS PostgreSQL mengisolasi enrollment, tugas, bimbingan, dokumen dan nilai; RPC lintas pemilik ditolak | NOT RUN dengan JWT/PostgREST asli |
| A05 | PASS | Direct UPDATE role/ACC dan perubahan istimewa ditolak; mahasiswa tidak dapat publish nilai atau mengubah akses | NOT RUN |
| A06 | PASS | Nilai draft, sempro_notes, audit, modul privat/tanpa URL tidak terbaca mahasiswa | NOT RUN |
| B01 | PASS | Tiga alternatif judul, ACC admin dan tampilan judul konsisten | NOT RUN |
| B02 | PASS | Submit menambah versi/timestamp dan mengubah status | NOT RUN |
| B03 | PASS | Non-HTTPS, kredensial pada URL, keterangan kosong ditolak | NOT RUN |
| B04 | PASS | Revisi → versi 2; catatan lama tetap ada | NOT RUN |
| B05 | PASS | ACC menambah satu pembilang; refresh/berganti peran demo menampilkan progres yang sesuai | NOT RUN: dua perangkat/database bersama |
| B06 | PASS | Reopen mewajibkan alasan, progres turun, audit menyimpan alasan | NOT RUN |
| B07 | PASS | Submit berulang dan review versi lama ditolak; mutasi terisolasi dalam RPC | NOT RUN: contention paralel multi-client nyata |
| B08 | PASS | 13 target diproses sampai ACC; utilitas 100%/nol target; tambah/nonaktifkan template menjaga riwayat | NOT RUN |
| C01 | PASS | Tanggal mulai, akhir hari WIB, override individu, dan overdue saat review | NOT RUN: server time Supabase asli |
| C02 | PASS | Batas hari 10/11, sebelum mulai, program selesai, closed program menolak mutasi | NOT RUN |
| C03 | PASS | Pengajuan, penjadwalan dan catatan bimbingan di browser/SQL | NOT RUN |
| C04 | PASS | Pengumuman individu tidak terlihat oleh mahasiswa lain | NOT RUN |
| C05 | PASS | Modul tanpa URL tersembunyi; link nyata dapat dipasang; modul privat dilindungi RLS | NOT RUN |
| C06 | PASS | Link HTTPS, target _blank dan rel noopener noreferrer; tambah/edit dokumen milik sendiri | NOT RUN: izin Google Drive sebenarnya |
| D01 | PASS | Enam nilai, 0/100, bobot, nilai tidak lengkap/di luar rentang ditolak | NOT RUN |
| D02 | PASS | 85/75/60 dan di bawahnya; regresi 84.95 dibulatkan 85.0 konsisten dengan SQL numeric | NOT RUN pada Supabase, PASS PostgreSQL lokal |
| D03 | PASS | Draft privat; publikasi terlihat pemilik, tidak mahasiswa lain; nilai publik dikunci | NOT RUN |
| E01 | PASS | Seluruh 12 route admin pada 360×800, 390×844, 768×1024, 1366×768 tanpa horizontal overflow; form mahasiswa 360px | NOT RUN pada HP fisik |
| E02 | PASS | Tema tersimpan, keyboard/skip link, fokus dialog, Escape, emulasi reduced motion; screenshot ditinjau | NOT RUN: screen reader dan audit kontras terukur |
| E03 | PASS | Loading pada mock SDK, mutasi jaringan gagal menampilkan error dan tidak memberi sukses palsu | NOT RUN: kondisi jaringan Supabase nyata |
| E04 | PASS | Reload/hash route, sesi demo per tab, aset relative subfolder | NOT RUN: Auth/session nyata |
| E05 | PASS | Payload HTML tampil sebagai teks dan tidak mengeksekusi script | NOT RUN: uji tambahan pada data live |
| F01 | PASS | Server lokal menyajikan /thesiscamp/ tanpa rewrite atau perubahan root website | NOT RUN pada staging hosting |
| F02 | PASS | Audit subset produksi index.html/assets; config kosong, demo gagal aktif di hostname production.invalid | NOT RUN: audit paket hosting yang benar-benar diunggah |
| F03 | NOT RUN | Deployment dilarang sampai persetujuan pemilik | NOT RUN |

## Perbaikan yang diuji

1. Alias SQL bertabrakan dengan variabel record saat menghitung tenggat; alias diubah dan uji migrasi/RPC ulang lulus.
2. ID permintaan bimbingan demo tertimpa payload; ID dibuat terpisah dari payload dan alur penjadwalan diuji ulang.
3. Konten dialog tertutup tersisa pada DOM saat berganti sesi; konten dibersihkan pada event close.
4. Label select dipisah dari kontrol agar nama aksesibel tidak tercampur teks opsi.
5. Nilai nol dipertahankan saat membuka draft rubrik kembali.
6. Perhitungan desimal JS 84.95 sempat menghasilkan 84.9. Tes regresi dijalankan dan gagal sebelum perbaikan, lalu lulus setelah aritmetika integer berskala diterapkan; SQL numeric juga memverifikasi 85.0.
7. Koreksi dokumen menggunakan pemeriksaan kepemilikan server dan tidak dapat mengubah enrollment pemilik.

## Screenshot

- [Dashboard desktop 1366px](screenshots/admin-1366.png)
- [Dashboard mobile 360px](screenshots/admin-360.png)
- [Tema gelap desktop](screenshots/admin-dark-1366.png)
- [Beranda mahasiswa 360px](screenshots/student-360.png)
- [Dialog pengumpulan 360px](screenshots/submission-360.png)

Screenshot adalah full-page capture. Elemen fixed/backdrop menggambarkan viewport pertama; halaman di luar viewport ikut tertangkap pada gambar panjang. Data yang terlihat hanya fixture generik.

## Syarat tersisa

Proyek Supabase khusus, tiga akun privat beserta profil/enrollment, public signup dimatikan, tanggal mulai, URL modul nyata dan izin Drive, SMTP/pemulihan sandi, validasi JWT/RLS melalui REST/RPC asli, uji dua perangkat dan HP fisik. Checklist langkah nyata ada di [LIVE_CHECKLIST.md](LIVE_CHECKLIST.md). Lokasi hosting dan deployment memerlukan persetujuan terpisah.
