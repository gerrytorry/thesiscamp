# Product Requirements Document — ThesisCamp
Versi 1.0 | Bahasa Indonesia | Simulasi seminar proposal, bukan sidang akhir

## 1. Tujuan
Membantu Tiro Malik Al Hamid membimbing Radit dan Zain menjalani simulasi penelitian selama 10 hari. Keduanya belajar memilih judul, meninjau literatur, menyusun BAB I–III, menerima revisi, dan mempertahankan proposal dalam sempro. Aplikasi bukan platform kampus resmi.

## 2. Ruang lingkup MVP
- Aplikasi web statis HTML5, CSS3, Vanilla JavaScript; tanpa framework frontend, Laravel, WordPress, PHP application server, atau build wajib.
- Backend bersama: Supabase (database dan autentikasi; sinkronisasi data melalui refresh/re-fetch, realtime bila layak). Google Drive/Docs untuk dokumen; aplikasi menyimpan tautan, bukan file besar.
- Deployment pada hosting lhick.my.id. URL usulan /thesiscamp/; gunakan relative paths agar subdirektori/subdomain dapat dipilih tanpa rewrite khusus. Website utama harus tetap utuh.
- Hanya 3 akun yang disiapkan admin. Tidak ada pendaftaran publik. Tidak ada chat realtime kompleks, ranking publik, atau pengumuman melalui WhatsApp otomatis. Tidak ada BAB IV/V sebagai hasil penelitian.
- Bahasa UI Indonesia, zona waktu Asia/Jakarta. Tanggal mulai diatur admin, hari 1 sampai 10 inklusif. Jadwal bimbingan siang–sore fleksibel; tidak mengasumsikan jam tetap.

## 3. Peran
| Fitur | Admin Tiro | Mahasiswa |
|---|---|---|
| Dashboard dan progres | Kedua mahasiswa | Progres sendiri |
| Profil penelitian dan pilihan judul | Baca, setujui, beri revisi | Ajukan dan edit milik sendiri sebelum ACC; ajukan perubahan setelah ACC |
| Timeline dan tugas | Buat, ubah, atur tenggat | Lihat tugas sendiri |
| Pengumpulan | Review, ACC, beri catatan | Ajukan tautan dan keterangan; kirim ulang revisi |
| Bimbingan | Jadwalkan, tanggapi, catat | Ajukan bimbingan dan lihat catatan sendiri |
| Dokumen dan modul | Kelola tautan | Lihat modul dan kelola tautan sendiri |
| Sempro | Jadwal, pertanyaan, penilaian | Lihat jadwal dan nilai sendiri setelah dipublikasikan |
| Notifikasi | Lihat pengajuan baru | Lihat notifikasi pribadi |
| Pengaturan | Tanggal mulai, nama, akses | Profil dasar dan logout |

Role dan identitas akun tidak dapat diubah oleh pengguna mahasiswa. Mahasiswa tidak dapat membaca catatan, pengumpulan, dokumen, atau penilaian mahasiswa lain. Admin tidak membutuhkan akun mahasiswa terpisah.

## 4. Timeline dan target
Sediakan seed template yang dapat diedit sebelum program dimulai. Setiap mahasiswa punya 13 target berikut; target dapat ditambah/dinonaktifkan oleh admin (perubahan denominator transparan). Tenggat default akhir hari lokal, admin dapat mengganti.

| Hari | Target | Bukti minimal |
|---|---|---|
| 1 | Pengajuan judul | 3 alternatif judul dengan alasan dan masalah |
| 2 | Persetujuan judul | 1 judul yang dipilih disertai urgensi, metode awal, data potensial |
| 2 | Referensi awal | Referensi nyata dan relevan yang bisa diverifikasi |
| 3–4 | BAB I | Latar belakang, identifikasi, rumusan, batasan, tujuan, manfaat, sistematika |
| 4 | Revisi BAB I | Dokumen hasil perbaikan; catatan perubahan |
| 5–6 | BAB II | Studi terdahulu, research gap, teori, metode, indikator dan kerangka pemikiran; hipotesis jika perlu |
| 6 | Revisi BAB II | Dokumen hasil perbaikan; catatan perubahan |
| 7–8 | BAB III | Desain, tempat/waktu, objek, alat, variabel, pengumpulan data, flowchart, prosedur, model/pengujian, analisis |
| 8 | Revisi BAB III | Dokumen hasil perbaikan; catatan perubahan |
| 9 | Sitasi dan daftar pustaka | Sitasi IEEE atau gaya sesuai ketentuan simulasi; referensi dapat diverifikasi |
| 9 | Proposal final | Dokumen BAB I–III yang konsisten, tanpa hasil fiktif |
| 9 | PPT sempro | Tautan presentasi dan latihan |
| 10 | Seminar proposal | Penilaian simulasi oleh admin |

Tugas revisi BAB dapat di-ACC dengan catatan "tidak memerlukan revisi tambahan" apabila tidak ada koreksi, sehingga tidak memaksa revisi palsu. Bimbingan/ulasan tidak mengharuskan lu menemani terus; mahasiswa mengerjakan sendiri, admin meninjau secara bergantian.

## 5. Alur inti
- Mahasiswa login → dashboard pribadi → pilih target → simpan draf/ubah status sedang dikerjakan → isi tautan dokumen dan keterangan → kirim untuk review.
- Admin mendapat indikator antrean review → buka pengajuan, buka tautan di tab baru → catat revisi atau ACC.
- Revisi menyimpan catatan lama; mahasiswa mengirim versi baru. Admin kembali meninjau versi terbaru. ACC hanya oleh admin.
- Status: belum dikerjakan → sedang dikerjakan → menunggu review → (perlu revisi → menunggu review) atau disetujui. Admin dapat membuka ulang ACC dengan alasan yang tercatat. Tidak menghapus pengumpulan historis.
- Progres = jumlah target aktif disetujui / jumlah target aktif × 100, dibulatkan. Tidak dihitung dari jumlah dokumen/klik. Jika tidak ada target, tampilkan 0% dan pesan yang jelas.
- Keterlambatan adalah badge turunan dari tenggat yang lewat dan target belum ACC, bukan status workflow baru. Jangan menyembunyikan keterlambatan saat review.
- Setelah hari 10 tampilkan program selesai; tetap izinkan review/revisi jika admin belum menutup program. Waktu dihitung dari tanggal mulai, bukan tanggal perangkat yang tidak diverifikasi bila dapat dihindari.

## 6. Halaman dan komponen UI
### Publik
Login sederhana: email dan sandi, loading, pesan kesalahan, logout. Tidak ada dashboard publik, self-registration, atau kredensial demo di produksi.

### Admin
- Dashboard: countdown, hari aktif, dua kartu progres, judul atau belum ditetapkan, target overdue, antrean review, kegiatan terbaru, shortcut ke peserta.
- Mahasiswa: detail masing-masing, proposal judul, profil penelitian, progres dan riwayat.
- Timeline & Target: kalender/list 10 hari, filter peserta/status, edit detail/tenggat, set status dengan aturan.
- Bimbingan: permintaan, penjadwalan, catatan dan status.
- Revisi: antrean dengan filter, catatan, akses versi lama, aksi ACC/revisi dengan konfirmasi.
- Dokumen & Modul: tautan, judul, kategori, buka dokumen.
- Seminar Proposal: jadwal, catatan pertanyaan, rubrik, simpan draft nilai dan publikasi.
- Pengumuman: publikasi kepada semua peserta atau individu.
- Pengaturan: tanggal mulai, konfigurasi dasar, reset password melalui jalur aman. Tidak ada penghapusan data massal tanpa konfirmasi.

### Mahasiswa
- Beranda: nama, judul, hari aktif, progres, target berikutnya, catatan revisi, pengumuman.
- Profil Penelitian, Timeline, Tugas Saya, Bimbingan, Revisi Saya, Dokumen Saya, Modul, Seminar Proposal, Notifikasi.
- Form pengumpulan dengan validasi tautan HTTPS dan keterangan, tombol kirim, status dan riwayat. Jangan meminta upload file besar.
- Tampilan mobile: navigasi bawah Beranda/Tugas/Bimbingan/Lainnya; halaman lain melalui menu Lainnya. Desktop: sidebar.
- Tidak ada akses nilai siswa lain. Hasil hanya tampil saat admin mempublikasikan.

## 7. Sempro
Durasi per mahasiswa: pembukaan 5 menit, presentasi 15, tanya jawab 30, evaluasi 10. Jadwal dapat diubah.
Rubrik (nilai tiap aspek 0–100, bobot total 100):
- Penguasaan judul dan masalah: 15%
- BAB I: 15%
- BAB II: 20%
- BAB III: 25%
- Jawaban pertanyaan: 15%
- Presentasi dan kualitas naskah: 10%

Nilai akhir = jumlah nilai aspek × bobot/100. Gunakan nilai akhir yang dibulatkan satu desimal dan keputusan dari nilai yang sama: ≥85 lulus tanpa revisi; ≥75 lulus dengan revisi minor; ≥60 revisi mayor; <60 sempro ulang. Semua ini aturan simulasi, bukan kebijakan perguruan tinggi. Rubrik harus lengkap sebelum publikasi; tampilkan komentar dan revisi akhir.

## 8. Modul awal
Admin dapat menautkan PDF nyata (belum disertakan dalam paket):
1. Struktur_Skripsi_Teknik_Rapi.pdf
2. Definisi_Bab_dan_Subbab_Skripsi_Teknik.pdf
3. Panduan_Skripsi_Teknik_Rata_Kanan_Kiri.pdf
4. Toolkit_Skripsi_Mahasiswa_Teknik.pdf
5. Bank_Pertanyaan_Sempro_Mahasiswa_Teknik.pdf (disarankan admin-only sampai hari latihan; admin dapat mengubah visibilitas)
Jangan membuat tautan dummy seakan-akan sudah tersedia. Modul tanpa URL tampil "Belum tersedia" untuk admin saja.

## 9. Desain
Nama ThesisCamp. Subjudul "10-Day Research & Proposal Program". Gunakan font Manrope/Inter dengan fallback system; palet putih/off-white, teks charcoal, aksen biru (#2563EB), hijau untuk ACC, amber revisi, merah overdue yang terukur, abu-abu netral. Light/dark mode dengan pilihan tersimpan lokal hanya untuk preferensi tema. Layout desktop sidebar 240px, dashboard dua kolom peserta, kartu ringan, grafik progres sederhana; mobile 360px ke atas menggunakan kartu bertumpuk dan menu bawah. Hindari gradien berlebihan, badge dekoratif, animasi berat. Semua status dikenali lewat teks, bukan warna saja. Gunakan touch target minimal 44px, focus ring, label form, kontras memadai, reduced motion.

## 10. Kriteria selesai
Semua alur inti berfungsi secara nyata, perubahan tersimpan bersama lintas akun/perangkat, dan kebijakan database mencegah akses tidak berizin. Tunjukkan loading, empty state, error, retry; tidak mengklaim sukses ketika operasi gagal. Uji skenario di TEST_PLAN.md. Dokumentasikan konfigurasi, pengaturan akun, migrasi, deploy subfolder, dan batasan yang belum diuji. Jangan publish sebelum pemilik menyetujui target hosting dan hasil tes.
