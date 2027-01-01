# Catatan Verifikasi Penggunaan AI

Dokumen ini mencatat hasil verifikasi manusia atas keluaran AI.

## Format entri

### [Tanggal] [Topik/ID kebutuhan]
- **Prompt/artefak:** (tautkan file prompt atau bagian dokumen)
- **Klaim/keluaran AI:** 
- **Cara verifikasi:** (baca kode, jalankan tes, cek dokumen resmi, cek sumber domain)
- **Hasil:** (benar / salah / sebagian)
- **Koreksi manusia:** 
- **Status:** terverifikasi / asumsi / perlu dicek

## Entri

### 2027-01-01 Analisis konsistensi dokumen (pra-implementasi SRS)
- **Prompt/artefak:** `docs/penggunaan-ai/prompts/001-analisis-dokumen.md`
- **Klaim/keluaran AI:** ringkasan proyek, daftar inkonsistensi dokumen, celah implementasi, pemetaan syarat Tugas 2, pertanyaan terbuka.
- **Cara verifikasi:** verifikasi manual terhadap `README.md`, `docs/PRD.md`, `docs/arsitektur/ARCHITECTURE.md`, `TECH_STANDARDS.md`, `docs/planning/DEVELOPMENT_PLAN.md`, `docs/planning/TODO.md`, `AGENTS.md`, `configs/products/*.json`, `package.json`, `server/prisma/schema.prisma`, `.github/workflows/ci.yml`, dan struktur folder `docs/`.
- **Hasil:** sebagian (analisis berbasis repo; tidak ada eksekusi tes/deploy/cek CI remote).
- **Koreksi manusia:** (isi jika tim menemukan kesalahan).
- **Status:** sebagian terverifikasi.

### 2027-01-01 Nilai domain (suhu, masa simpan, interval donor)
- **Prompt/artefak:** kebutuhan FR-TMP/FR-EXP/FR-FRK/FR-DON dan konstanta kode.
- **Klaim/keluaran AI/kode:** PRBC 2–6°C simpan 35 hari; TC 20–24°C simpan 5 hari; FFP -25 s.d -18°C simpan 365 hari; interval donor 60 hari; peringatan kedaluwarsa 7 hari.
- **Cara verifikasi:** cek `server/src/modules/temperature/temperature.constants.ts`, `server/src/modules/fractionation/shelf-life.constants.ts`, `configs/products/*.json`. **Belum** diverifikasi ke pedoman resmi (WHO/PMK/standar UTD).
- **Hasil:** asumsi terpusat di kode/konfigurasi.
- **Koreksi manusia:** perlu verifikasi sumber resmi sebelum penggunaan di luar konteks kuliah.
- **Status:** asumsi / perlu dicek.

### 2027-01-01 Penyusunan/rapikan SRS (Abduh)
- **Prompt/artefak:** permintaan user "kerjakan saya abduh zahid attholibi kerjakan di branck AZ aja ya" (sesi agent); artefak `docs/SRS.md`, `docs/SRS.html`, `docs/SRS.pdf`.
- **Klaim/keluaran AI:** merapikan encoding/karakter rusak di SRS, menambah diagram domain ringkas + penomoran ulang bagian domain, menambah ringkasan antarmuka API yang merujuk ke `docs/api/README.md`, menghasilkan ulang `docs/SRS.html` dan `docs/SRS.pdf`.
- **Cara verifikasi:** cek diff/isi `docs/SRS.md` (FR/NFR, model fitur C1-C5, produk P1-P3, matriks keterlacakan) terhadap `docs/PRD.md`, `TECH_STANDARDS.md`, `docs/arsitektur/ARCHITECTURE.md`, `configs/products/*.json`, dan struktur kode modul; render PDF via Microsoft Edge headless (`--print-to-pdf`).
- **Hasil:** dokumen SRS lebih rapi dan konsisten secara internal; PDF berhasil dibuat (`docs/SRS.pdf`). Kebenaran nilai domain (suhu/masa simpan/interval donor) tetap asumsi dan belum diverifikasi ke sumber resmi. Dokumen SRS belum divalidasi terhadap template resmi Tugas 2 karena `docs/referensi/` tidak ada di repo.
- **Koreksi manusia:** perlu review anggota tim, terutama pemilik fondasi/cold chain untuk bagian teknis, dan verifikasi nilai domain.
- **Status:** sebagian terverifikasi.

### 2027-01-01 Verifikasi awal nilai domain (Abduh)
- **Prompt/artefak:** permintaan user "boleh lanjut" (lanjutan tugas AZ); artefak `docs/verifikasi-nilai-domain.md`, pembaruan `docs/SRS.md`, `docs/planning/TODO.md`.
- **Klaim/keluaran AI:** merangkum temuan sumber publik untuk suhu penyimpanan, masa simpan komponen, interval donor, dan istilah UTD/BDRS; memetakan ke nilai yang dipakai kode/config.
- **Cara verifikasi:** web search + pembacaan kutipan sumber publik (PMK No. 91/2015 Kemenkes PDF/JDIH, PP No. 7/2011, WHO cold chain manual, WHO educational modules on clinical use of blood, halaman Kemenkes/PMI sebagai konteks sekunder). Dibandingkan dengan konstanta di `server/src/modules/temperature/temperature.constants.ts`, `server/src/modules/fractionation/shelf-life.constants.ts`, `configs/products/*.json`.
- **Hasil:** sebagian didukung. Suhu PRBC 2-6 C, TC 20-24 C, masa simpan TC 5 hari, dan istilah UTD/BDRS didukung sumber. Rentang/masa simpan FFP perlu keputusan karena bergantung kategori suhu (-18 s.d -25 C, < -25 C, dst). Masa simpan PRBC 35 hari adalah default yang umum tetapi bergantung antikoagulan/validasi. Interval donor 60 hari **berisiko tidak selaras** dengan komunikasi umum 12 minggu/3 bulan; detail PMK 91/2015 poin C.6 perlu dicek langsung.
- **Koreksi manusia:** tim perlu memutuskan nilai final interval donor dan kebijakan FFP (suhu target + masa simpan). Jangan ubah kode produksi tanpa persetujuan pemilik fondasi/konfigurasi.
- **Status:** sebagian terverifikasi / asumsi terjustifikasi.

### 2027-01-01 Verifikasi penuh lint/typecheck/test/build (Abduh)
- **Prompt/artefak:** permintaan user "langsung saja jalankan ya"; log `C:\Users\Slimbook 14 R5\AppData\Local\Temp\opencode\verify-test.log`.
- **Klaim/keluaran AI:** menjalankan `npm ci`, `npm run db:generate`, `npm run db:migrate:prod` (basis data `hemachain_test` dan `hemachain_cektest_test`), lalu `npm run lint`, `npm run typecheck`, `npm run test` (tanpa dan dengan `RUN_DB_TESTS=true`), dan `npm run build`.
- **Cara verifikasi:** eksekusi langsung skrip npm di repo; mengulang dua tes gagal pada basis data bersih untuk memastikan bukan kontaminasi data.
- **Hasil:** `lint`, `typecheck`, `build` lolos. `test` tanpa DB lolos (37 passed, 28 skipped). `test` dengan DB: **2 gagal dari 65** (63 passed), deterministik pada basis data bersih:
  1. `src/modules/users/users.test.ts` FR-USR-02: `PATCH /api/users/:id` mengembalikan 409 (bukan 200) karena `updateUser` menambah `userRoles` dengan `create` tanpa menghapus peran lama sehingga tabrakan kunci unik `(userId, role)`.
  2. `src/modules/temperature/rendi-flow.test.ts` FR-DST-01/02: respons `POST /api/shipments` mengembalikan status komponen `AVAILABLE` (bukan `DISTRIBUTED`) karena objek `shipment` diambil sebelum pembaruan status komponen dalam transaksi.
  Kedua modul berada di luar kepemilikan AZ; tidak ada perubahan kode yang dilakukan.
- **Koreksi manusia:** diperlukan perbaikan oleh pemilik fondasi (modul `users`) dan pemilik modul cold chain/distribusi (`delivery`), lalu ulangi `npm run test` dengan `RUN_DB_TESTS=true`. CI (`RUN_DB_TESTS=true`) akan merah sebelum perbaikan ini.
- **Status:** terverifikasi (menemukan 2 cacat kode di luar cakupan AZ).
