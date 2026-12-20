# Verifikasi integrasi sebelum penggunaan bersama

Daftar ini dijalankan pada proyek Supabase TEST setelah setup README selesai. Belum dijalankan oleh implementasi lokal karena kredensial/proyek belum tersedia.

1. Buka tiga browser/context terpisah, login pembimbing, mahasiswa A, mahasiswa B. Periksa nama/role. Logout dan pastikan tombol Back/reload tidak memulihkan data tanpa sesi.
2. Tanpa login, buka URL /thesiscamp/#tugas dan coba REST tabel memakai public key saja: data harus ditolak/tidak tersedia. Pastikan public signup dimatikan pada Supabase; uji POST /auth/v1/signup pada proyek test untuk memastikan signup ditolak, tanpa menggunakan email peserta nyata sebagai percobaan.
3. Dengan access token A dari sesi test, baca enrollment/assignment/submission/document/guidance/score milik B melalui REST: respons tidak boleh mengandung baris B. Uji app_action submit/research/guidance/document menggunakan enrollment atau assignment B: harus ditolak.
4. Uji direct PATCH profiles.role/active, task_assignments.status/due_at dan sempro_scores memakai token mahasiswa: semua harus ditolak. Uji RPC review/approve_title/settings/access/publish_score: harus ditolak. Jangan menguji dengan service-role key yang melewati RLS.
5. Simpan nilai draft, pertanyaan penguji dan modul privat sebagai admin. Mahasiswa tidak boleh membaca sempro_scores draft, sempro_notes, audit_log atau modul tersebut, termasuk melalui REST langsung. Setelah publikasi, hanya pemilik nilai dapat membaca hasil.
6. Selesaikan satu alur judul, pengumpulan, revisi, versi 2, ACC, buka ulang ACC dan alasan. Periksa audit/notifikasi/transaksi. Kirim dua permintaan submit/review berdekatan: hanya transisi sah yang boleh diterima. Satu versi terbaru hanya memiliki satu review; review versi lama ditolak.
7. Pada dua perangkat berbeda, refresh setelah ACC: pembilang/denominator/progres harus sama dan bertambah satu target. Nonaktifkan satu target dan periksa denominator berubah tanpa menghapus sejarah.
8. Ubah tanggal mulai dan satu tenggat dalam WIB; periksa hari 10, hari 11, overdue saat menunggu review, serta status program ditutup. Jika tidak ada target aktif, harus tampil 0% dan pesan jelas.
9. Jadwalkan bimbingan, umumkan ke semua/individu, pasang modul dan dokumen. Periksa izin Drive menggunakan akun tujuan. Membuka URL tidak membuktikan izin kepada peserta lain.
10. Uji pemulihan sandi melalui email/SMTP nyata, redirect tepat ke aplikasi, ubah sandi, lalu login ulang. Jangan menaruh password/token di screenshot atau laporan.
11. Uji koneksi lambat/offline saat baca dan kirim. Tidak boleh muncul sukses palsu; data belum terkirim tetap bisa diperbaiki/dikirim ulang. Refresh harus mengambil jam/data server terbaru.
12. Uji satu HP fisik serta desktop: keyboard, scroll, menu bawah, dialog, tema, teks panjang, tautan aman, error dan loading. Simpan screenshot tanpa informasi pribadi.

Deployment tetap memerlukan persetujuan terpisah atas lokasi hosting dan hasil pengujian. Setelah izin deploy, jalankan F03 dengan pembimbing laptop dan dua mahasiswa HP, serta pastikan root website utama utuh.
