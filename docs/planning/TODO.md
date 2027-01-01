# TODO HemaChain

Pembaruan terakhir: 31 Desember 2026 · Batas pengumpulan: **8 Januari 2027, 23.59 WIB**

Legenda: `[ ]` belum · `[x]` selesai · **M** Must · **S** Should · **C** Could
Pemilik adalah usulan awal dan dapat disesuaikan. Setiap commit sebaiknya memuat ID kebutuhan, mis. `feat(FR-STK-01): catat komponen masuk`.

**Pemilik (irisan fitur):**
- **AG** = Agi Abdul Gani: fondasi, konfigurasi, auth, CI/CD
- **AA** = Agnia Amalia: stok, permintaan, alokasi, laporan
- **RF** = Rendi Fauzi: cold chain, kedaluwarsa, pengiriman
- **AZ** = Abduh Zahid: donor, lab, fraksionasi, CSV

---

## Fase 0: Persiapan (21–23 Des)

### Repositori dan proyek
- [ ] **M** (AG) Buat repositori GitHub publik dan undang anggota serta dosen
- [x] **M** (AG) Susun struktur folder (`server/`, `client/`, `configs/`, `docs/`)
- [x] **M** (AG) Salin `PRD.md`, `ARCHITECTURE.md`, `TODO.md`, `DEVELOPMENT_PLAN.md` ke `docs/`
- [x] **M** (AG) Buat `AGENTS.md` untuk OpenCode (aturan modul, ID kebutuhan, larangan menyalin kode per produk)
- [x] **M** (AG) Inisialisasi backend (Express + TS + Prisma) dan frontend (React + Vite + Tailwind)
- [ ] **M** (semua) Pasang PostgreSQL lokal; buat basis data `hemachain_dev` dan `hemachain_test`; salin `.env.example` menjadi `.env`
- [x] **M** (AG) Skrip npm baku (`dev`, `dev:p1..p3`, `build`, `start:prod`, `db:migrate`, `db:seed`)
- [ ] **M** (AG) Pipeline GitHub Actions: lint + tes
- [ ] **M** (AG) **Deploy kerangka kosong ke cloud** (membuktikan jalur deploy sejak awal)
- [ ] **S** (semua) Konvensi: format commit, penamaan branch, template PR/issue

### Dokumen awal
- [x] (semua) Tugas 1 selesai dan sudah dianalisis
- [x] (semua) Deskripsi Tugas 2 dan contoh template SRS dibaca
- [x] (semua) Draf PRD, arsitektur, TODO, rencana pengembangan
- [ ] **M** (semua) Tinjau dan sepakati model fitur final (20 fitur, 5 batasan, 3 produk)
- [x] **M** (AZ) Kerangka `docs/SRS.md` mengikuti template contoh (perlu validasi dengan template resmi Tugas 2 bila tersedia)
- [ ] **M** (semua) Buat folder `docs/penggunaan-ai/` dan mulai mencatat prompt sejak hari pertama
- [x] **S** (AZ) Verifikasi nilai domain awal: masa simpan, rentang suhu, interval donor, istilah UTD/BDRS (WHO/PMK/PP/sumber sekunder) didokumentasikan di `docs/verifikasi-nilai-domain.md`; masih perlu keputusan final tim untuk interval donor 60 hari vs 12 minggu dan rentang/masa simpan FFP

---

## Fase 1: Fondasi dan inti (24–27 Des)

### Konfigurasi dan variabilitas (AG)
- [x] **M** Skema konfigurasi (Zod) dan loader `PRODUCT_CONFIG`: FR-CFG-01
- [x] **M** Validator model fitur (grup OR/XOR, C1-C5) dengan pesan error jelas: FR-CFG-01
- [x] **M** Registry modul dan penyaringan route (404 untuk fitur nonaktif): FR-CFG-02
- [x] **M** `GET /api/config`: FR-CFG-03
- [x] **M** Tiga file konfigurasi: `p1`, `p2`, `p3`
- [x] **M** Tes validator (konfigurasi valid dan tidak valid): FR-CFG-01

### Pengguna dan akses (AG)
- [x] **M** Login, hash kata sandi, JWT: FR-USR-01, NFR-03
- [x] **M** Kelola akun dan peran (ADMIN): FR-USR-02
- [x] **M** Middleware RBAC: FR-USR-03
- [x] **M** Seed akun demo per peran

### Stok dan permintaan (AA)
- [x] **M** Skema Prisma inti: Facility, User, Hospital, BloodComponent, StatusLog, BloodRequest
- [x] **M** Catat komponen masuk: FR-STK-01
- [x] **M** Status komponen + riwayat (siapa, kapan): FR-STK-02, NFR-09
- [x] **M** Daftar dan filter stok: FR-STK-03
- [x] **S** Buang komponen dengan alasan: FR-STK-04
- [x] **M** Buat permintaan RS: FR-REQ-01
- [x] **M** Penuhi permintaan (pencocokan jenis, golongan, rhesus): FR-REQ-02
- [x] **M** Status permintaan: FR-REQ-03
- [x] **M** Laporan stok ringkas: FR-RPT-01

### Frontend dasar (AA, AG)
- [x] **M** Layout, login, navigasi yang mengikuti `/api/config`
- [x] **M** Layar stok, layar permintaan, layar laporan
- [x] **M** Layar kelola pengguna
- [ ] **S** Tampilan responsif 360 px: NFR-02

**Gerbang Fase 1:** produk inti berjalan lokal dan sudah ter-deploy sebagai P1 awal.

---

## Fase 2: Fitur variabel utama (28–31 Des)

### Jenis Komponen dan Alokasi (AA)
- [x] **M** Pembatasan jenis komponen sesuai konfigurasi: FR-CMP-01
- [x] **M** Strategi alokasi manual: FR-ALC-01
- [x] **M** Strategi alokasi FEFO: FR-ALC-02
- [ ] **M** Tes lintas konfigurasi (manual vs FEFO) — tes sudah ditulis di `server/src/modules/stock/agnia-flow.test.ts`, belum dijalankan karena PostgreSQL lokal tidak tersedia

### Pemantauan Suhu (RF)
- [x] **M** CRUD peralatan pendingin: FR-TMP-01
- [x] **M** Catat log suhu dan tandai penyimpangan: FR-TMP-02
- [x] **S** Penempatan komponen dan validasi rentang suhu: FR-TMP-03
- [x] **M** Layar peralatan dan grafik/tabel log suhu

### Kedaluwarsa (RF)
- [x] **M** Daftar komponen mendekati kedaluwarsa: FR-EXP-01
- [x] **S** Otomatis menandai KEDALUWARSA: FR-EXP-02

### Rilis P1
- [ ] **M** (AG) Deploy **P1 BDRS Dasar** ke cloud dan uji akses publik
- [ ] **M** (semua) Uji P1 end-to-end secara manual dan catat hasilnya

**Gerbang Fase 2:** P1 live; sudah ada tiga fitur variabel berjalan (OR, XOR, Pemantauan Suhu).

---

## Fase 3: Alur donor sampai fraksionasi (1–3 Jan)

### Donor, lab, fraksionasi (AZ)
- [x] **M** Skema: Donor, DonationEvent, WholeBloodBag, LabTest
- [x] **M** CRUD pendonor: FR-DON-01
- [x] **M** Kegiatan donor + aturan interval minimal: FR-DON-02
- [x] **M** Kegiatan donor menghasilkan kantong: FR-DON-03
- [x] **S** Catat hasil uji saring: FR-LAB-01
- [x] **S** Status kelayakan kantong: FR-LAB-02
- [x] **S** Fraksionasi kantong LAYAK menjadi komponen + hitung masa simpan: FR-FRK-01
- [x] **M** Layar donor, kegiatan donor, uji lab, fraksionasi

### Integrasi (AG, AA)
- [x] **M** Event `component.created`, `bag.tested` terhubung antar modul
- [ ] **M** Tes lintas konfigurasi untuk P2 - tes ditulis di `server/src/modules/donors/abduh-flow.test.ts`, belum dijalankan karena PostgreSQL lokal tidak tersedia

### Rilis P2
- [ ] **M** (AG) Deploy **P2 UTD Menengah** ke cloud
- [ ] **M** (semua) Uji P2 dan perbaiki bug

**Gerbang Fase 3:** P1 dan P2 live dengan perbedaan fitur jelas (syarat minimal terpenuhi).

---

## Fase 4: Tambahan, pengujian, dan dokumen akhir (4–6 Jan)

### Fitur tambahan (jika waktu cukup)
- [x] **S** (RF) Peringatan excursion + karantina otomatis: FR-EXC-01
- [x] **S** (RF) Pengiriman ke RS: FR-DST-01, FR-DST-02
- [x] **C** (AZ) Ekspor CSV: FR-CSV-01
- [ ] **C** (AG) Deploy **P3 UTD Lengkap**

### Pengujian
- [ ] **M** Setiap kebutuhan Must punya minimal satu tes otomatis: NFR-06
- [ ] **M** Jalankan tes inti pada P1, P2 (dan P3 jika ada)
- [ ] **S** Cek responsif 360 px dan 1280 px: NFR-02
- [ ] **S** Uji beban sederhana: NFR-01

### Dokumen
- [x] **M** (AZ) `docs/SRS.md` lengkap: domain, model fitur, FR, NFR, antarmuka, matriks keterlacakan, rencana (draf, perlu review tim)
- [x] **M** (AZ) Buat dan simpan **`docs/SRS.pdf`**; pastikan tanpa baris Petunjuk dan tanpa teks `[kurung siku]`
- [x] **M** (AZ) Perbarui diagram domain (hasil Tugas 1 + perubahan) dan catat perubahannya di SRS
- [ ] **M** (AG) Final `docs/arsitektur/` sesuai kenyataan implementasi
- [ ] **M** (RF) `docs/api/` dokumentasi endpoint
- [ ] **M** (semua) `docs/planning/` berisi iterasi, pembagian tugas, dan progres sebenarnya
- [ ] **M** (semua) `docs/penggunaan-ai/` lengkap: model dan versi, harness (OpenCode), teks prompt utama, catatan hasil AI vs hasil revisi, refleksi
- [ ] **M** (semua) Tandai di SRS dan README kebutuhan yang belum dikerjakan

---

## Fase 5: Finalisasi dan pengumpulan (7–8 Jan)

### README (AG)
- [ ] **M** Nama produk dan deskripsi singkat
- [ ] **M** Nama dan NIM seluruh anggota
- [ ] **M** Link web setiap produk live beserta nama konfigurasinya
- [ ] **M** Akun demo per peran
- [ ] **M** Cara menjalankan lokal
- [ ] **M** Cara mengganti konfigurasi produk
- [ ] **M** Daftar isi folder `docs/`
- [ ] **M** Daftar fitur belum dikerjakan

### Repositori
- [ ] **M** Isi bagian **About**: satu link di *Website*, link lainnya di *Description*
- [ ] **M** Repositori publik atau dosen sudah diundang
- [ ] **M** Riwayat commit menunjukkan kontribusi keempat anggota
- [ ] **M** ID kebutuhan muncul di tes, commit, atau issue
- [ ] **M** Tidak ada rahasia (token, `.env`) di repositori

### Verifikasi akhir (7 Jan)
- [ ] **M** Buka semua link live dari perangkat lain dan coba akun demo
- [ ] **M** Pastikan layanan cloud tidak tertidur/kedaluwarsa dan akan tetap aktif sampai penilaian
- [ ] **M** Coba clone bersih, isi `.env`, lalu jalankan `npm run dev:p1`, `dev:p2`, `dev:p3` (dan P3 bila ada)
- [ ] **M** Bekukan kode (code freeze)

### Pengumpulan
- [ ] **M** Perwakilan kelompok mengumpulkan link repositori di Google Classroom (**target 7 Jan**, batas 8 Jan 23.59 WIB)
- [ ] **M** Cek bahwa link yang dikirim dapat dibuka tanpa login

---

## Hutang teknis dan catatan

- [ ] Verifikasi ke sumber resmi: istilah UTD/UDD, masa simpan komponen, interval donor minimal
- [ ] Putuskan penyedia cloud final setelah uji deploy kerangka
- [ ] Pertimbangkan E2E Playwright bila ada sisa waktu
- [ ] Pastikan konten dari AI diverifikasi manusia sebelum dicatat sebagai "terverifikasi"

## Aturan pemangkasan cakupan (jika waktu mepet)

Urutan dikorbankan, paling akhir lebih dulu: Ekspor CSV → P3 → Pengiriman → Peringatan Excursion → Fraksionasi/Lab → FR-STK-04 → FR-EXP-02. **Jangan** korbankan: FR Inti, P1 dan P2 live, SRS PDF, dokumentasi AI, README.