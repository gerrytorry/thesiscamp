# Kriteria pengujian ThesisCamp
Laporkan PASS/FAIL/NOT RUN beserta alasan. Jalankan pada data uji terisolasi; jangan melakukan perubahan produksi tanpa izin.

| ID | Skenario | Hasil diharapkan |
|---|---|---|
| A01 | Login admin, Radit, Zain; logout | Role benar dan sesi berakhir saat logout |
| A02 | Pengguna anonim membuka halaman/data | Login diwajibkan, data tidak tersedia |
| A03 | Percobaan daftar akun publik | Tidak ada registrasi publik |
| A04 | Mahasiswa akses ID milik mahasiswa lain melalui URL/API | Ditolak database, bukan sekadar disembunyikan |
| A05 | Student mencoba mengubah role/status ACC/nilai langsung | Ditolak database |
| A06 | Student mencoba membaca draft penilaian atau modul admin | Ditolak |
| B01 | Mahasiswa mengajukan 3 alternatif judul; admin ACC satu | Judul yang disetujui tampil konsisten di dashboard |
| B02 | Mahasiswa kirim link tugas valid | Menunggu review, versi dan timestamp tercatat |
| B03 | Kirim link non-HTTPS/teks kosong yang diwajibkan | Validasi jelas dan tidak mengirim |
| B04 | Admin minta revisi; student submit ulang | Catatan lama tersimpan, versi baru menunggu review |
| B05 | Admin ACC; dua perangkat refresh | Progres sama, bertambah tepat satu |
| B06 | Admin buka ulang ACC dengan alasan | Progres berkurang, audit tercatat |
| B07 | Pengumpulan ganda / review versi lama | Tidak membuat status salah; pesan konflik jelas |
| B08 | Semua 13 target ACC | Progres 100%; jika tidak ada target, 0% |
| C01 | Set tanggal mulai/tenggat | Timeline 10 hari benar dalam WIB, overdue tepat |
| C02 | Hari ke-10 dan hari ke-11 | Menampilkan sempro dan status selesai dengan benar |
| C03 | Mahasiswa ajukan bimbingan; admin jadwalkan | Kedua akun melihat perubahan terkait |
| C04 | Pengumuman semua/individu | Hanya penerima yang relevan melihat |
| C05 | Modul tanpa URL atau modul tersembunyi | Tidak ada link palsu atau akses tidak berhak |
| C06 | Tautan eksternal dokumen | Buka aman; validasi akses Drive terpisah |
| D01 | Isi 6 nilai termasuk batas 0/100 | Bobot tepat, validasi, tidak NaN |
| D02 | Nilai 85,75,60 dan tepat di bawah batas | Keputusan sesuai PRD |
| D03 | Simpan draft lalu publikasikan | Draft admin-only; setelah publikasi hanya pemiliknya melihat |
| E01 | 360×800, 390×844, 768×1024, 1366×768 | Tidak terpotong/overflow; navigasi dan form usable |
| E02 | Light/dark mode dan keyboard | Kontras, fokus, label, toggle, reduced motion |
| E03 | Slow/failed network | Loading dan error jelas, tidak memberi sukses palsu |
| E04 | Reload/back browser, subfolder route | Routing dan relative asset links berjalan; session sesuai |
| E05 | Input catatan berisi HTML/script | Tampil sebagai teks, tidak dieksekusi |
| F01 | Jalankan dari subfolder staging | Tidak mengubah root site, assets berjalan dan konfigurasi benar |
| F02 | Audit source/config produksi | Tidak ada service-role key, password, demo aktif atau data siswa di repo |
| F03 | Verifikasi deployment | Admin laptop dan dua mahasiswa HP dapat login/sinkron setelah izin deploy |

Uji manual real-device (minimal satu HP) setelah sesi desktop/browser. Ambil screenshot halaman kunci 360px dan 1366px. Jangan mengklaim tes produksi dilakukan jika belum ada hosting, akses akun, atau Supabase yang dikonfigurasi.
