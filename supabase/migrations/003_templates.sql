begin;
insert into public.programs(name) values('ThesisCamp');
insert into public.tasks(program_id,title,day_start,day_due,sort_order,description)
select p.id,v.title,v.day_start,v.day_due,v.sort_order,v.description from public.programs p cross join (values
 ('Pengajuan judul',1,1,1,'Tiga alternatif judul, alasan, dan masalah penelitian.'),
 ('Persetujuan judul',2,2,2,'Judul terpilih, urgensi, metode awal, dan data potensial.'),
 ('Referensi awal',2,2,3,'Referensi nyata, relevan, dan dapat diverifikasi.'),
 ('BAB I',3,4,4,'Latar belakang, identifikasi, rumusan, batasan, tujuan, manfaat, dan sistematika.'),
 ('Revisi BAB I',4,4,5,'Dokumen hasil perbaikan dan catatan perubahan; boleh ACC tanpa revisi tambahan.'),
 ('BAB II',5,6,6,'Studi terdahulu, research gap, teori, metode, indikator, dan kerangka pemikiran.'),
 ('Revisi BAB II',6,6,7,'Dokumen hasil perbaikan dan catatan perubahan; boleh ACC tanpa revisi tambahan.'),
 ('BAB III',7,8,8,'Desain, tempat/waktu, objek, alat, variabel, pengumpulan data, flowchart, prosedur, pengujian, dan analisis.'),
 ('Revisi BAB III',8,8,9,'Dokumen hasil perbaikan dan catatan perubahan; boleh ACC tanpa revisi tambahan.'),
 ('Sitasi dan daftar pustaka',9,9,10,'Sitasi konsisten; referensi nyata dan dapat diverifikasi.'),
 ('Proposal final',9,9,11,'BAB I–III konsisten tanpa hasil fiktif.'),
 ('PPT sempro',9,9,12,'Tautan presentasi dan latihan.'),
 ('Seminar proposal',10,10,13,'Pembukaan 5, presentasi 15, tanya jawab 30, evaluasi 10 menit.')
) as v(title,day_start,day_due,sort_order,description);
insert into public.modules(program_id,title,sort_order,visible_to_students)
select p.id,v.title,v.n,v.n<>5 from public.programs p cross join (values
 ('Struktur_Skripsi_Teknik_Rapi.pdf',1),
 ('Definisi_Bab_dan_Subbab_Skripsi_Teknik.pdf',2),
 ('Panduan_Skripsi_Teknik_Rata_Kanan_Kiri.pdf',3),
 ('Toolkit_Skripsi_Mahasiswa_Teknik.pdf',4),
 ('Bank_Pertanyaan_Sempro_Mahasiswa_Teknik.pdf',5)
) as v(title,n);
commit;
