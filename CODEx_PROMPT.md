# Prompt eksekusi untuk Codex

Bangun aplikasi web ThesisCamp berdasarkan AGENTS.md, PRD.md, DATABASE.md dan TEST_PLAN.md dalam folder ini. Ini simulasi skripsi mahasiswa teknik selama 10 hari; pengguna Tiro (admin/pembimbing/penguji), Radit dan Zain (mahasiswa). Opsi B: mahasiswa dapat mengajukan judul, tugas, bimbingan dan revisi; hanya admin dapat ACC dan memberi nilai. Fokus pada proposal BAB I–III.

Gunakan HTML5, CSS3 dan Vanilla JS, tidak perlu framework atau proses build produksi. Backend Supabase, dokumen Google Drive. Buat desktop dashboard dan mobile UI yang benar-benar responsif dan menarik dengan tema minimalist academic dashboard. Hosting target lhick.my.id, jalur usulan /thesiscamp/; jangan deploy atau menimpa website utama sebelum saya menyetujui lokasi dan hasil tes. Gunakan relative paths. Jangan menaruh key rahasia di frontend.

Kerjakan secara bertahap:
1. Baca spesifikasi, cek konflik, lalu bangun shell dan UI lengkap dengan demo lokal eksplisit (tanpa klaim sync).
2. Buat schema SQL, RLS, RPC, auth flow, data-access layer, dan petunjuk membuat 3 akun serta konfigurasi. Pastikan isolasi data tiap mahasiswa.
3. Implementasikan timeline/target, pengajuan, review/revisi/ACC, bimbingan, dokumen, modul, notifikasi dan rubrik sempro.
4. Jalankan pengujian di TEST_PLAN.md, perbaiki bug/overflow/aksi yang gagal, pastikan tidak ada data dummy dalam produksi.
5. Tulis README lengkap: cara menjalankan, konfigurasi Supabase, migration, pengaturan akun, tanggal mulai, pemasangan link modul, deploy subfolder hosting, backup, batasan. Sertakan laporan hasil tes dan screenshot desktop/mobile.

Jangan berhenti setelah menyajikan konsep visual; hasil akhir harus bisa dijalankan. Jika belum punya konfigurasi Supabase, selesaikan semua yang bisa diuji lokal dan beri petunjuk yang spesifik; jangan mengarang kredensial atau mengklaim sinkronisasi berhasil. Minta saya mengisi tanggal mulai, tiga email dan lokasi hosting bila dibutuhkan; jangan minta service-role key atau password untuk disimpan di project. Jangan lakukan deployment sebelum persetujuan. Prioritaskan fitur inti pengumpulan, review, revisi dan progres sebelum fitur tambahan.
