# Spesifikasi Kebutuhan Perangkat Lunak (SRS)
# HemaChain

| Item | Keterangan |
|---|---|
| Proyek | HemaChain — Software Product Line Rantai Pasok Darah dan Cold Chain |
| Mata kuliah | Rekayasa Perangkat Lunak Spesifik Domain (RPLSD) |
| Tugas | Tugas 2: Pengembangan Software (kelanjutan Tugas 1) |
| Kelompok | 02 |
| Versi dokumen | 0.2 (draf kerja) |
| Tanggal | 1 Januari 2027 |
| Batas pengumpulan | 8 Januari 2027, 23.59 WIB |

## Anggota Kelompok

| No | Nama | NIM | Irisan utama |
|---:|---|---|---|
| 1 | Agi Abdul Gani | 10223110 | Fondasi, konfigurasi, auth/RBAC, CI/CD, deploy |
| 2 | Agnia Amalia | 10223112 | Stok, permintaan, alokasi, laporan, frontend inti |
| 3 | Rendi Fauzi | 10223069 | Cold chain, kedaluwarsa, excursion, pengiriman |
| 4 | Abduh Zahid | 10223030 | Donor, lab, fraksionasi, CSV, SRS/dokumen domain |

## Riwayat Perubahan Dokumen

| Versi | Tanggal | Perubahan | Penulis |
|---|---|---|---|
| 0.1 | 21 Des 2026 | Draf awal PRD/rencana/arsitektur | Tim |
| 0.2 | 1 Jan 2027 | Penyusunan SRS terstruktur, model fitur, FR/NFR, keterlacakan, asumsi domain | Abduh (dengan bantuan AI, diverifikasi manual) |

---

## 1. Pendahuluan

### 1.1 Tujuan
Dokumen ini mendefinisikan kebutuhan perangkat lunak HemaChain, sebuah *software product line* (SPL) berbasis web untuk mengelola rantai pasok darah transfusi dan pemantauan cold chain. Satu basis kode menghasilkan beberapa produk melalui file konfigurasi fitur, tanpa menyalin kode per produk.

### 1.2 Ruang Lingkup
HemaChain membantu Unit Transfusi Darah (UTD) dan Bank Darah Rumah Sakit (BDRS) mengelola:
- akun pengguna dan akses berbasis peran;
- stok komponen darah (PRBC, TC, FFP) beserta status dan masa kedaluwarsa;
- permintaan komponen darah dari rumah sakit dan alokasi (manual atau FEFO);
- pemantauan suhu peralatan pendingin dan penanganan penyimpangan suhu (cold chain);
- alur donor, uji saring laboratorium, dan fraksionasi darah (produk UTD);
- pengiriman komponen ke rumah sakit;
- laporan stok dan ekspor CSV.

### 1.3 Definisi, Akronim, dan Singkatan

| Istilah | Arti |
|---|---|
| UTD | Unit Transfusi Darah |
| BDRS | Bank Darah Rumah Sakit |
| PRBC | Packed Red Blood Cells (sel darah merah pekat) |
| TC | Thrombocyte Concentrate (konsentrat trombosit) |
| FFP | Fresh Frozen Plasma |
| FEFO | First Expired, First Out |
| Cold chain | Rantai penyimpanan/pengiriman bersuhu terkendali |
| Temperature excursion | Penyimpangan suhu di luar rentang operasi peralatan |
| SPL | Software Product Line |
| FR/NFR | Functional/Non-Functional Requirement |

### 1.4 Referensi
- `docs/PRD.md` — Product Requirements Document HemaChain.
- `docs/arsitektur/ARCHITECTURE.md` — arsitektur dan mekanisme variabilitas.
- `TECH_STANDARDS.md` — standar teknologi dan konvensi kode.
- `docs/planning/DEVELOPMENT_PLAN.md` dan `docs/planning/TODO.md` — rencana dan status pengerjaan.
- `configs/products/*.json` — konfigurasi produk P1/P2/P3.
- Kode sumber `server/src/` dan `client/src/` sebagai implementasi acuan.

### 1.5 Gambaran Dokumen
Dokumen ini memuat deskripsi umum produk, model domain, model fitur SPL, kebutuhan fungsional/non-fungsional, antarmuka, batasan/desain, matriks keterlacakan, dan asumsi/verifikasi.

---

## 2. Deskripsi Umum

### 2.1 Perspektif Produk
HemaChain adalah aplikasi web mandiri (bukan pengganti SIMRS/SIMDONOR). Satu instalasi melayani satu fasilitas. Backend menyediakan API JSON; frontend React memakai API yang sama. Perbedaan produk ditentukan oleh file konfigurasi yang divalidasi saat startup.

### 2.2 Fungsi Produk
- Autentikasi pengguna dan kontrol akses per peran.
- Validasi konfigurasi produk dan *feature gating* (menu/route API).
- Pencatatan dan pemantauan stok komponen darah.
- Permintaan rumah sakit dan alokasi komponen.
- Pencatatan suhu peralatan pendingin.
- Peringatan kedaluwarsa dan karantina otomatis saat excursion (sesuai konfigurasi).
- Pencatatan donor, kegiatan donor, kantong darah utuh.
- Pencatatan uji saring lab dan penentuan kelayakan kantong.
- Fraksionasi kantong layak menjadi komponen.
- Pengiriman ke rumah sakit dan ekspor CSV (sesuai konfigurasi).

### 2.3 Karakteristik Pengguna

| Peran | Deskripsi | Produk |
|---|---|---|
| ADMIN | Mengelola akun/peran dan pengaturan operasional | Semua |
| STOCK_OFFICER (Petugas Stok) | Mengelola stok, alokasi, pemenuhan permintaan, pengiriman | Semua |
| HOSPITAL_STAFF (Staf RS) | Mengajukan dan memantau permintaan komponen | Semua |
| DONOR_OFFICER (Petugas Donor) | Mengelola pendonor dan kegiatan donor | P2, P3 |
| LAB_OFFICER (Petugas Lab) | Mencatat uji saring dan fraksionasi | P2, P3 |

Catatan: nama peran di kode/API memakai enum Inggris (`STOCK_OFFICER`, `HOSPITAL_STAFF`, `DONOR_OFFICER`, `LAB_OFFICER`) sesuai `TECH_STANDARDS.md`.

### 2.4 Batasan Umum
- Tidak ada integrasi SIMRS/SIMDONOR/sistem nasional.
- Tidak ada sensor IoT sungguhan; log suhu diinput manual lewat API/UI.
- Tidak ada pencatatan pasien penerima transfusi.
- Tidak ada multi-cabang dalam satu instalasi.
- Data demo bukan data nyata.

### 2.5 Asumsi dan Ketergantungan
- Node.js LTS, npm, dan basis data tersedia (lihat bagian 7).
- Browser modern digunakan pengguna.
- Nilai domain bawaan (suhu, masa simpan, interval donor, volume) adalah konfigurasi/konstanta sementara dan perlu verifikasi sumber resmi.

---

## 3. Model Domain

### 3.1 Ringkasan Domain
Domain mencakup alur darah transfusi: pendonor melakukan kegiatan donor menghasilkan kantong darah utuh; kantong diuji saring; kantong layak difraksionasi menjadi komponen darah (PRBC/TC/FFP); komponen disimpan pada peralatan pendingin yang dipantau suhunya; komponen dialokasikan untuk permintaan rumah sakit; komponen dapat dikirim ke rumah sakit.

### 3.2 Entitas Utama

| Entitas (kode) | Deskripsi |
|---|---|
| `Facility` | Fasilitas UTD/BDRS pemilik instalasi |
| `User` / `UserRole` | Pengguna sistem dan perannya |
| `Hospital` | Rumah sakit pemohon/penerima |
| `Donor` | Data pendonor |
| `DonationEvent` | Kegiatan donor |
| `WholeBloodBag` | Kantong darah utuh hasil donor |
| `LabTest` | Hasil uji saring per kantong |
| `BloodComponent` | Komponen darah (PRBC/TC/FFP) |
| `ComponentStatusLog` | Riwayat perubahan status komponen |
| `BloodRequest` / `BloodRequestLine` | Permintaan RS dan baris kebutuhan |
| `CoolingEquipment` | Peralatan pendingin/cool box |
| `TemperatureLog` | Catatan suhu peralatan |
| `Shipment` / `ShipmentItem` | Pengiriman komponen ke RS |

### 3.3 Diagram Domain (ringkas)

```mermaid
classDiagram
  direction LR
  class Facility
  class User
  class Donor
  class DonationEvent
  class WholeBloodBag
  class LabTest
  class BloodComponent
  class CoolingEquipment
  class TemperatureLog
  class Hospital
  class BloodRequest
  class BloodRequestLine
  class Shipment
  class ShipmentItem
  class ComponentStatusLog

  Facility "1" -- "0..*" User
  Donor "1" -- "0..*" DonationEvent
  DonationEvent "1" -- "1" WholeBloodBag
  WholeBloodBag "1" -- "0..*" LabTest
  WholeBloodBag "1" -- "0..*" BloodComponent
  CoolingEquipment "0..1" -- "0..*" BloodComponent
  CoolingEquipment "1" -- "0..*" TemperatureLog
  Hospital "1" -- "0..*" BloodRequest
  BloodRequest "1" -- "1..*" BloodRequestLine
  BloodRequestLine "0..1" -- "0..*" BloodComponent
  Shipment "1" -- "1..*" ShipmentItem
  ShipmentItem "1" -- "1" BloodComponent
  BloodComponent "1" -- "0..*" ComponentStatusLog
  User "1" -- "0..*" ComponentStatusLog : mencatat
```

Catatan: diagram ini merangkum entitas utama hasil penyesuaian Tugas 1 ke implementasi Tugas 2. Detail atribut/tipe lengkap mengikuti `server/prisma/schema.prisma`.


### 3.4 Perubahan dari Tugas 1 (Domain Model)

| No | Perubahan | Alasan |
|---:|---|---|
| 1 | `UnitDonorDarah` menjadi `Facility` (UTD/BDRS) | Mendukung dua jenis fasilitas |
| 2 | Relasi Peralatan–Komponen menjadi asosiasi | Komponen bukan bagian fisik permanen peralatan |
| 3 | `BloodComponent` memiliki `status`, `bloodGroup`, `rhesus` | Diperlukan alokasi, filter, dan audit |
| 4 | `BloodComponent` diperlakukan sebagai abstraksi domain dengan subtipe PRBC/TC/FFP | Kejelasan generalisasi |
| 5 | Ditambah `Shipment` | Mewakili distribusi/cold chain pengiriman |
| 6 | Atribut turunan tidak disimpan ganda (mis. masa simpan dihitung) | Menghindari redundansi |
| 7 | Ditambah `User` dan `ComponentStatusLog` | Akses dan audit status |
| 8 | Visibilitas atribut diagram domain disederhanakan | Detail desain dipindah ke implementasi |

### 3.5 Aturan Domain Kunci
- Komponen memiliki status: `AVAILABLE`, `QUARANTINED`, `ALLOCATED`, `DISTRIBUTED`, `EXPIRED`, `DISCARDED`.
- Perubahan status komponen dicatat di `ComponentStatusLog` (siapa, kapan, alasan).
- Alokasi hanya untuk komponen yang cocok (jenis, golongan darah, rhesus) dan tersedia.
- FEFO memilih komponen yang paling cepat kedaluwarsa terlebih dahulu.
- Kantong yang lolos uji saring (`ELIGIBLE`) saja yang boleh difraksionasi.
- Fraksionasi menghasilkan komponen sesuai jenis aktif konfigurasi produk.
- Log suhu di luar rentang operasi ditandai sebagai excursion; fitur excursion alert dapat mengkarantina komponen terkait.
- Komponen yang melewati masa kedaluwarsa ditandai `EXPIRED` (saat dibaca/sinkronisasi sesuai implementasi).

---

## 4. Software Product Line (Model Fitur)

### 4.1 Model Fitur

Fitur wajib (inti):
- Pengguna dan Akses
- Stok Komponen Darah
- Permintaan Rumah Sakit
- Laporan Stok

Grup OR — Jenis Komponen (pilih minimal 1):
- PRBC
- TC
- FFP

Grup XOR — Alokasi Komponen (pilih tepat 1):
- Alokasi Manual (`MANUAL`)
- Alokasi FEFO (`FEFO`)

Fitur opsional:
- Manajemen Donor (`donorManagement`)
- Pengujian Laboratorium (`labTesting`)
- Fraksionasi Komponen (`fractionation`)
- Pemantauan Suhu (`temperatureMonitoring`)
- Peringatan Temperature Excursion (`excursionAlert`)
- Pengiriman ke RS (`delivery`)
- Peringatan Kedaluwarsa (`expiryAlert`)
- Ekspor CSV (`csvExport`)

### 4.2 Batasan Lintas Fitur

| ID | Batasan | Makna |
|---|---|---|
| C1 | `labTesting => donorManagement` | Pengujian lab membutuhkan manajemen donor |
| C2 | `fractionation => labTesting` | Fraksionasi membutuhkan pengujian lab |
| C3 | `excursionAlert => temperatureMonitoring` | Peringatan excursion membutuhkan pemantauan suhu |
| C4 | `delivery => temperatureMonitoring` | Pengiriman membutuhkan pemantauan suhu |
| C5 | `TC in componentTypes => temperatureMonitoring` | Komponen TC membutuhkan pemantauan suhu |

### 4.3 Konfigurasi Produk

| Fitur | P1 BDRS Dasar | P2 UTD Menengah | P3 UTD Lengkap |
|---|:---:|:---:|:---:|
| Inti | ✓ | ✓ | ✓ |
| PRBC | ✓ | ✓ | ✓ |
| TC | - | - | ✓ |
| FFP | - | ✓ | ✓ |
| Alokasi Manual | ✓ | - | - |
| Alokasi FEFO | - | ✓ | ✓ |
| Manajemen Donor | - | ✓ | ✓ |
| Pengujian Laboratorium | - | ✓ | ✓ |
| Fraksionasi Komponen | - | ✓ | ✓ |
| Pemantauan Suhu | ✓ | ✓ | ✓ |
| Peringatan Excursion | - | - | ✓ |
| Pengiriman ke RS | - | - | ✓ |
| Peringatan Kedaluwarsa | - | ✓ | ✓ |
| Ekspor CSV | - | - | ✓ |

Berkas konfigurasi:
- `configs/products/p1-bdrs-dasar.json`
- `configs/products/p2-utd-menengah.json`
- `configs/products/p3-utd-lengkap.json`

Ketiga konfigurasi memenuhi OR/XOR dan C1-C5.

---

## 5. Kebutuhan Fungsional

### 5.1 Kebutuhan Inti

| ID | Kebutuhan | Prioritas |
|---|---|---|
| FR-USR-01 | Sistem menyediakan login dengan email dan kata sandi. | Must |
| FR-USR-02 | ADMIN dapat membuat, menonaktifkan, dan mengubah akun serta peran pengguna. | Must |
| FR-USR-03 | Sistem membatasi akses layar/endpoint sesuai peran. | Must |
| FR-CFG-01 | Sistem memvalidasi file konfigurasi produk terhadap model fitur saat startup dan menolak konfigurasi tidak valid. | Must |
| FR-CFG-02 | Fitur yang tidak aktif tidak ditampilkan di navigasi dan endpoint-nya tidak dipasang (404). | Must |
| FR-CFG-03 | Sistem menyediakan endpoint konfigurasi aktif untuk frontend (`GET /api/config`). | Must |
| FR-STK-01 | Petugas dapat mencatat komponen darah masuk (jenis, golongan, rhesus, volume, tanggal produksi/kedaluwarsa, sumber). | Must |
| FR-STK-02 | Sistem mengelola status komponen (AVAILABLE, QUARANTINED, ALLOCATED, DISTRIBUTED, EXPIRED, DISCARDED) dan mencatat riwayat perubahan (pelaku/waktu/alasan). | Must |
| FR-STK-03 | Petugas dapat melihat dan memfilter stok komponen. | Must |
| FR-STK-04 | Petugas dapat membuang komponen dengan alasan. | Should |
| FR-REQ-01 | Staf RS dapat membuat permintaan komponen darah. | Must |
| FR-REQ-02 | Petugas stok dapat memenuhi permintaan dengan mengalokasikan komponen yang cocok. | Must |
| FR-REQ-03 | Sistem mengelola status permintaan (NEW, PARTIALLY_FULFILLED, FULFILLED, CANCELLED). | Must |
| FR-RPT-01 | Sistem menyediakan laporan stok ringkas. | Must |

### 5.2 Kebutuhan Fitur Variabel

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-CMP-01 | Sistem hanya menerima/menampilkan jenis komponen yang dipilih konfigurasi. | Jenis Komponen (OR) | Must |
| FR-ALC-01 | Mode manual: petugas memilih komponen sendiri saat alokasi. | Alokasi Manual (XOR) | Must |
| FR-ALC-02 | Mode FEFO: sistem memilih komponen yang paling cepat kedaluwarsa. | Alokasi FEFO (XOR) | Must |
| FR-TMP-01 | ADMIN/petugas berwenang dapat mengelola data peralatan pendingin. | Pemantauan Suhu | Must |
| FR-TMP-02 | Petugas dapat mencatat log suhu peralatan; sistem menandai penyimpangan. | Pemantauan Suhu | Must |
| FR-TMP-03 | Sistem memvalidasi kecocokan rentang suhu peralatan dengan jenis komponen saat penempatan. | Pemantauan Suhu | Should |
| FR-EXC-01 | Saat excursion terdeteksi, sistem mencatat peringatan dan dapat mengkarantina komponen terkait. | Peringatan Excursion | Should |
| FR-EXP-01 | Sistem menampilkan daftar komponen yang mendekati kedaluwarsa (N hari). | Peringatan Kedaluwarsa | Must |
| FR-EXP-02 | Sistem menandai komponen lewat kedaluwarsa sebagai EXPIRED. | Peringatan Kedaluwarsa | Should |
| FR-DON-01 | Petugas donor dapat mengelola data pendonor. | Manajemen Donor | Must |
| FR-DON-02 | Sistem mencatat kegiatan donor dan menolak donor yang belum melewati interval minimal. | Manajemen Donor | Must |
| FR-DON-03 | Kegiatan donor yang diterima menghasilkan satu kantong darah utuh. | Manajemen Donor | Must |
| FR-LAB-01 | Petugas lab dapat mencatat hasil uji saring per kantong. | Pengujian Lab | Must |
| FR-LAB-02 | Sistem menentukan kelayakan kantong (PENDING/ELIGIBLE/NOT_ELIGIBLE). | Pengujian Lab | Must |
| FR-FRK-01 | Kantong ELIGIBLE dapat difraksionasi menjadi komponen sesuai jenis aktif; masa simpan dihitung otomatis. | Fraksionasi | Must |
| FR-DST-01 | Petugas dapat membuat pengiriman komponen ke RS. | Pengiriman | Should |
| FR-DST-02 | Sistem mencatat suhu berangkat/tiba dan konfirmasi penerimaan. | Pengiriman | Should |
| FR-CSV-01 | Pengguna berwenang dapat mengekspor data stok/permintaan ke CSV berdasarkan rentang tanggal. | Ekspor CSV | Could |

---

## 6. Kebutuhan Non-Fungsional

| ID | Kategori | Kebutuhan | Verifikasi |
|---|---|---|---|
| NFR-01 | Kinerja | Layar utama dan penyimpanan data utama merespons < 1 detik (p95) untuk data contoh 500 komponen. | Uji beban sederhana/manual |
| NFR-02 | Kegunaan | Layar utama dapat dipakai pada lebar 360 px dan 1280 px tanpa gulir horizontal. | Uji responsif manual |
| NFR-03 | Keamanan | Kata sandi di-hash (`bcryptjs`), sesi JWT berlaku 12 jam, akses produksi lewat HTTPS. | Review kode + uji API |
| NFR-04 | Integritas | Validasi aturan domain di server; operasi multi-baris memakai transaksi. | Uji unit/API |
| NFR-05 | Pemeliharaan | Fitur opsional dipasang lewat modul/registry; tidak ada `if` fitur tersebar di modul fitur. | Review kode |
| NFR-06 | Pengujian | Setiap kebutuhan Must memiliki minimal satu tes otomatis; cakupan logika inti ditargetkan >= 60%. | Laporan tes/CI |
| NFR-07 | Deployment | Satu basis kode; produk dipilih lewat `PRODUCT_CONFIG`; dapat dijalankan lokal dan di-deploy ke cloud. | Uji run/deploy |
| NFR-08 | Ketertelusuran | ID kebutuhan muncul pada nama tes/commit/issue. | Review repo |
| NFR-09 | Auditabilitas | Perubahan status komponen mencatat pelaku dan waktu. | Uji API/DB |

---

## 7. Antarmuka Eksternal

### 7.1 Antarmuka Pengguna
- Aplikasi web React.
- Bahasa UI: Bahasa Indonesia.
- Navigasi dan halaman dibatasi oleh fitur aktif dan peran pengguna.
- Halaman utama: login, dasbor, stok, permintaan, alokasi, laporan, pengguna.
- Halaman fitur opsional: suhu, excursion, kedaluwarsa, donor, lab, fraksionasi, pengiriman, ekspor CSV.

### 7.2 Antarmuka Perangkat Lunak/API
- Backend REST JSON dengan awalan `/api`.
- Autentikasi: `Authorization: Bearer <token>` (kecuali login/health).
- Detail endpoint ada di `docs/api/README.md`.

| Area | Endpoint | Peran/fitur |
|---|---|---|
| Auth/config | `POST /api/auth/login`, `GET /api/config`, `GET /api/health` | Umum / auth |
| Pengguna | `GET, POST /api/users` | ADMIN |
| Stok | `GET, POST /api/components`, `POST /api/components/:id/status` | Inti |
| Permintaan | `GET, POST /api/requests`, `POST /api/requests/:id/allocate`, `POST /api/requests/:id/cancel`, `GET/POST /api/hospitals` | Inti + XOR alokasi |
| Laporan | `GET /api/reports/stock` | Inti |
| Suhu | `GET, POST /api/equipment`, `POST /api/equipment/:id/temperature-logs` | `temperatureMonitoring` |
| Excursion | `GET /api/excursions` | `excursionAlert` |
| Kedaluwarsa | `GET /api/components/expiring` | `expiryAlert` |
| Pengiriman | `GET, POST /api/shipments`, aksi status penerimaan | `delivery` |
| Donor | `GET, POST /api/donors`, `GET, POST /api/donations` | `donorManagement` |
| Lab | `GET /api/bags`, `POST /api/bags/:id/tests` | `labTesting` |
| Fraksionasi | `POST /api/bags/:id/fractionate` | `fractionation` |
| CSV | `GET /api/reports/export.csv` | `csvExport` |

Format error baku:
```json
{ "error": "KODE_ERROR", "message": "Pesan dalam Bahasa Indonesia" }
```

### 7.3 Antarmuka Komunikasi
- HTTP/HTTPS.
- Server menyajikan API dan bundel frontend hasil build (satu service).

### 7.4 Antarmuka Perangkat Keras
- Tidak ada integrasi perangkat keras khusus. Input suhu dilakukan manual.

---

## 8. Batasan Desain dan Implementasi

- TypeScript strict, Node.js LTS, npm workspaces.
- Backend: Express 5 + Prisma + Zod.
- Frontend: React + Vite + Tailwind CSS + React Router + TanStack Query.
- Satu skema Prisma memuat seluruh entitas domain; fitur nonaktif dikontrol di lapisan modul/route/UI.
- Validasi konfigurasi startup: schema Zod + aturan OR/XOR + C1-C5.
- Tanpa Docker (sesuai keputusan tim saat ini).
- Nilai sensitif lewat environment variable (`.env` tidak dikomit).

**Catatan konsistensi teknis (perlu keputusan tim):** dokumen awal (`README/ARCHITECTURE/TECH_STANDARDS`) menyebut PostgreSQL, sedangkan implementasi saat ini (`server/prisma/schema.prisma` dan CI) menggunakan MySQL. Sebelum deploy final, tim harus menetapkan satu standar DB dan menyelaraskan dokumen + environment.

---

## 9. Matriks Keterlacakan (ringkas)

| ID | Implementasi utama | Tes/bukti | Status |
|---|---|---|---|
| FR-USR-01 | `server/src/core/auth/*`, `client/src/pages/LoginPage.tsx` | `server/src/core/auth/auth.test.ts` | Implementasi ada |
| FR-USR-02 | `server/src/modules/users/*`, `client/src/pages/UsersPage.tsx` | `server/src/modules/users/users.test.ts` (DB) | Implementasi ada |
| FR-USR-03 | middleware RBAC `server/src/core/auth/auth.middleware.ts` | tes modul/routes (sebagian), review kode | Implementasi ada |
| FR-CFG-01 | `server/src/config/*` | `server/src/config/product-config.test.ts` | Implementasi ada |
| FR-CFG-02 | `server/src/core/registry.ts`, `client/src/lib/feature-gating.ts` | `server/src/core/registry.test.ts`, `client/src/lib/feature-gating.test.ts` | Implementasi ada |
| FR-CFG-03 | `server/src/core/http/config.module.ts` | `server/src/core/http/config.test.ts` | Implementasi ada |
| FR-STK-01..04 | `server/src/modules/stock/*`, `client/src/pages/StockPage.tsx` | `server/src/modules/stock/agnia-flow.test.ts` (DB) | Implementasi ada |
| FR-REQ-01..03 | `server/src/modules/requests/*`, `client/src/pages/RequestsPage.tsx` | `server/src/modules/stock/agnia-flow.test.ts` (DB) | Implementasi ada |
| FR-RPT-01 | `server/src/modules/reports/*`, `client/src/pages/ReportsPage.tsx` | `server/src/modules/stock/agnia-flow.test.ts` (DB) | Implementasi ada |
| FR-CMP-01 | config `componentTypes`, validasi modul stok/permintaan | `product-config.test.ts`, tes alur modul (DB) | Implementasi ada |
| FR-ALC-01/02 | `server/src/modules/allocation/*`, request allocate flow | `allocation/compatibility.test.ts`, `stock/agnia-flow.test.ts` (DB) | Implementasi ada |
| FR-TMP-01..03 | `server/src/modules/temperature/*` | `temperature.rules.test.ts`, `temperature/rendi-flow.test.ts` (DB) | Implementasi ada |
| FR-EXC-01 | `server/src/modules/excursion/*` | `temperature/rendi-flow.test.ts` (DB) | Implementasi ada |
| FR-EXP-01/02 | `server/src/modules/expiry/*` | `expiry.rules.test.ts`, `temperature/rendi-flow.test.ts` (DB) | Implementasi ada |
| FR-DON-01..03 | `server/src/modules/donors/*`, `client/src/pages/DonorsPage.tsx` | `donors/abduh-flow.test.ts` (DB) | Implementasi ada |
| FR-LAB-01/02 | `server/src/modules/lab/*`, `client/src/pages/LabPage.tsx` | `lab.rules.test.ts`, `donors/abduh-flow.test.ts` (DB) | Implementasi ada |
| FR-FRK-01 | `server/src/modules/fractionation/*`, `client/src/pages/FractionationPage.tsx` | `shelf-life.constants.test.ts`, `donors/abduh-flow.test.ts` (DB) | Implementasi ada |
| FR-DST-01/02 | `server/src/modules/delivery/*`, `client/src/pages/DeliveryPage.tsx` | `temperature/rendi-flow.test.ts` (DB) | Implementasi ada |
| FR-CSV-01 | `server/src/modules/csv-export/*`, `client/src/pages/ExportPage.tsx` | `donors/abduh-flow.test.ts` (DB) | Implementasi ada |
| NFR-03 | bcryptjs/JWT/RBAC/env | `core/auth/auth.test.ts` | Sebagian terverifikasi |
| NFR-05 | module registry + event bus | `core/registry.test.ts` | Sebagian terverifikasi |
| NFR-08 | konvensi ID FR di tes/commit | nama tes FR-*, konvensi commit di docs | Proses berjalan |

---

## 10. Rencana Verifikasi

- Unit test: konfigurasi, aturan domain (FEFO/expiry/suhu/lab/fractionation).
- Integration/API test: alur modul dengan DB test (`RUN_DB_TESTS=true`).
- Uji gating produk: jalankan P1/P2/P3, pastikan menu/endpoint fitur nonaktif tidak tersedia.
- Uji manual demo: login per peran, alur stok-permintaan-alokasi, donor-lab-fraksionasi, suhu-excursion, pengiriman, CSV.
- Verifikasi dokumen: cek keterlacakan FR/NFR ke kode/tes dan konsistensi README/SRS/config.

## 11. Kebutuhan yang Belum Final / Risiko

- Link deployment P1/P2/P3 belum diisi di README.
- `docs/api/` dan bukti penggunaan AI masih perlu dilengkapi tim.
- Beberapa tes integrasi membutuhkan DB dan belum tentu dijalankan di semua lingkungan lokal.
- Nilai domain (suhu, masa simpan, interval donor) masih asumsi konfigurasi/konstanta; verifikasi awal dicatat di `docs/verifikasi-nilai-domain.md` dan masih perlu keputusan final tim/sumber resmi.
- Inkonsistensi PostgreSQL vs MySQL pada dokumen/implementasi harus diselesaikan.

## 12. Lampiran

### A. Akun Demo (seed)

| Peran | Email | Password | Produk |
|---|---|---|---|
| ADMIN | admin@hemachain.test | `Demo12345!` | Semua |
| STOCK_OFFICER | stok@hemachain.test | `Demo12345!` | Semua |
| HOSPITAL_STAFF | rs@hemachain.test | `Demo12345!` | Semua |
| DONOR_OFFICER | donor@hemachain.test | `Demo12345!` | P2, P3 |
| LAB_OFFICER | lab@hemachain.test | `Demo12345!` | P2, P3 |

### B. Nilai Domain Bawaan (asumsi terpusat, perlu verifikasi)

| Parameter | Nilai | Sumber kode |
|---|---|---|
| Suhu PRBC | 2–6 °C | `server/src/modules/temperature/temperature.constants.ts` |
| Suhu TC | 20–24 °C | sama |
| Suhu FFP | -25 s.d. -18 °C | sama |
| Masa simpan PRBC | 35 hari | `server/src/modules/fractionation/shelf-life.constants.ts` |
| Masa simpan TC | 5 hari | sama |
| Masa simpan FFP | 365 hari | sama |
| Volume default PRBC/TC/FFP | 250/50/200 mL | sama |
| Peringatan kedaluwarsa | 7 hari | `configs/products/*.json` (`rules.expiryWarningDays`) |
| Interval donor minimal | 60 hari | `configs/products/*.json` (`rules.minDonationIntervalDays`) |
