# Prompt 001 - Analisis Dokumen HemaChain

- Tanggal: 2027-01-01
- Agen/harness: OpenCode
- Model: (isi sesuai model yang dipakai saat sesi; contoh: opencode/big-pickle)
- Topik: Analisis konsistensi dokumen dan kesiapan implementasi (mode rencana)

## Prompt lengkap (apa adanya)

```text
MODE: PLAN. Hanya baca dan analisis. Jangan membuat, mengubah, atau menghapus file apa pun dan jangan menjalankan perintah yang mengubah sistem.

Konteks:
Proyek "HemaChain" adalah Tugas 2 mata kuliah Rekayasa Perangkat Lunak Spesifik Domain: sebuah software product line (satu basis kode, beberapa produk lewat file konfigurasi) untuk rantai pasok darah transfusi dan cold chain. Tim 4 orang, batas pengumpulan 8 Januari 2027 pukul 23.59 WIB. Ada dokumen persiapan di repositori ini.

Baca semua berkas berikut secara menyeluruh sebelum menjawab:
- README.md
- docs/PRD.md
- docs/arsitektur/ARCHITECTURE.md
- docs/arsitektur/TECH_STANDARDS.md
- docs/planning/DEVELOPMENT_PLAN.md
- docs/planning/TODO.md
- docs/referensi/ (jika ada: soal Tugas 2 dan contoh template SRS)

Keluaran yang saya minta, dalam Bahasa Indonesia dan terstruktur:

1. RINGKASAN PEMAHAMAN (maks. 15 baris): tujuan, produk P1/P2/P3, model fitur (grup OR/XOR, batasan C1 sampai C5), batasan teknologi, dan syarat penilaian.

2. KONSISTENSI ANTAR DOKUMEN: periksa ID kebutuhan (FR/NFR), nama fitur, nilai enum, istilah domain dan padanannya di kode, nama berkas konfigurasi, skrip npm, versi teknologi, serta pembagian tugas. Untuk setiap temuan sebut berkas dan bagian yang bertentangan, dan usulkan perbaikannya.

3. CELAH DAN RISIKO IMPLEMENTASI: hal yang belum didefinisikan dan akan menghambat pembangunan. Contoh yang perlu diperiksa: antarmuka antar modul dan event, kepemilikan skema Prisma, aturan kecocokan golongan darah dan rhesus, aturan FEFO, perhitungan masa kedaluwarsa dan lokasi nilai bawaannya, data seed dan akun demo, siapa yang membuat BloodComponent saat fraksionasi, perilaku saat fitur nonaktif, penanganan waktu dan zona waktu, serta batas cakupan tiap produk.

4. PEMERIKSAAN TERHADAP SYARAT TUGAS 2: untuk tiap syarat (minimal 2 produk live dari satu basis kode, model fitur >= 10 fitur dengan >= 1 grup OR/XOR dan >= 2 batasan, >= 3 konfigurasi valid, semua FR Inti dan >= 3 fitur variabel berjalan, SRS sesuai template dengan keterlacakan, dokumentasi arsitektur/planning/API/penggunaan AI, README lengkap, bukti kontribusi tiap anggota) nyatakan: sudah tercakup / belum / berisiko, beserta alasannya.

5. PERTANYAAN TERBUKA untuk diputuskan manusia: maksimal 10, urut dari dampak terbesar, masing-masing dengan opsi dan rekomendasi singkat.

6. USULAN URUTAN KERJA dan titik integrasi antar empat irisan (Agi: fondasi; Agnia: stok/permintaan/alokasi; Rendi: cold chain/kedaluwarsa/pengiriman; Abduh: donor/lab/fraksionasi/CSV), termasuk gerbang yang harus selesai sebelum irisan lain boleh mulai membangun.

Aturan: jangan mengarang fakta, selalu sebut sumber (berkas dan bagian), tandai asumsi dengan jelas, dan jangan menulis kode.
```

## Hasil AI (ringkas)
- Menghasilkan analisis konsistensi, celah risiko, pemetaan syarat Tugas 2, pertanyaan terbuka, dan usulan urutan kerja.
- Menemukan inkonsistensi utama: DB (PostgreSQL di dokumen vs MySQL di schema/CI), SRS/API/AI docs belum ada, status README terlalu optimistis.

## Revisi/verifikasi manusia
- Perlu verifikasi tim terhadap klaim "sudah berjalan" dengan menjalankan tes/build/deploy.
- Keputusan DB final harus ditetapkan oleh pemilik fondasi/tim.
