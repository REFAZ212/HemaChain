# Arsitektur HemaChain

Dokumen ini menjelaskan arsitektur lini produk HemaChain: struktur, teknologi, mekanisme variabilitas, dan deployment. Kebutuhan lengkap ada di [PRD](../PRD.md) dan SRS.

## 1. Prinsip arsitektur

1. **Satu basis kode, banyak produk.** Produk ditentukan oleh file konfigurasi, bukan salinan kode.
2. **Monolit modular.** Cukup sederhana untuk waktu kurang dari tiga minggu; setiap fitur opsional adalah modul tersendiri.
3. **Validasi di server.** Aturan domain (kelayakan kantong, kecocokan golongan, rentang suhu) tidak dipercayakan ke frontend.
4. **Gagal cepat.** Konfigurasi tidak valid membuat aplikasi menolak berjalan.
5. **Domain dulu.** Nama kelas dan tabel mengikuti model domain Tugas 1 yang diperbarui.

## 2. Gambaran komponen

```mermaid
flowchart LR
    subgraph Browser
        FE[Frontend React SPA]
    end
    subgraph Server[Server Node.js - satu instalasi per produk]
        CFG[Config Loader + Validator]
        REG[Module Registry]
        AUTH[Auth dan RBAC]
        CORE[Modul Inti: stok, permintaan, laporan, pengguna]
        OPT[Modul Opsional: donor, lab, fraksionasi, suhu, excursion, pengiriman, kedaluwarsa, csv]
    end
    DB[(PostgreSQL)]
    FILE[[File konfigurasi produk JSON]]

    FE -- HTTPS JSON --> AUTH
    AUTH --> CORE
    AUTH --> OPT
    FILE --> CFG
    CFG --> REG
    REG --> CORE
    REG -. hanya jika fitur dipilih .-> OPT
    CORE --> DB
    OPT --> DB
```

## 3. Teknologi

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS | Umum, cepat dimulai, mudah dibantu agen AI |
| Backend | Node.js 20, TypeScript, Express | Bahasa yang sama di dua sisi |
| Basis data | PostgreSQL 15 + Prisma ORM | Skema langsung dari model domain, migrasi mudah |
| Validasi | Zod | Skema konfigurasi dan request dengan tipe yang jelas |
| Autentikasi | JWT (sesi 12 jam) + bcrypt | Sederhana, memenuhi NFR-03 |
| Pengujian | Vitest + Supertest (API), Playwright (E2E, jika sempat) | Memenuhi NFR-06 |
| Runtime lokal | Node.js + PostgreSQL terpasang langsung (tanpa Docker) | Sederhana di Windows; jalan dengan `npm run dev` (NFR-07) |
| CI/CD | GitHub Actions | Tes dan deploy otomatis |
| Hosting | Render atau Railway (web service + PostgreSQL terkelola) | Mudah, ada tier gratis; cek batasan sebelum dipakai |

> Teknologi ini rekomendasi. Pilihan final dikunci di Fase 0 setelah uji deploy kerangka.

## 4. Struktur repositori

```
.
├── README.md
├── AGENTS.md                    # aturan untuk OpenCode
├── configs/
│   └── products/
│       ├── p1-bdrs-dasar.json
│       ├── p2-utd-menengah.json
│       └── p3-utd-lengkap.json
├── server/
│   ├── prisma/schema.prisma
│   └── src/
│       ├── config/              # loader, skema, model fitur, validator
│       ├── core/                # app, registry modul, auth, error handler
│       ├── modules/
│       │   ├── users/           # inti
│       │   ├── stock/           # inti
│       │   ├── requests/        # inti
│       │   ├── reports/         # inti
│       │   ├── allocation/      # XOR: manual atau FEFO
│       │   ├── donors/          # opsional
│       │   ├── lab/             # opsional
│       │   ├── fractionation/   # opsional
│       │   ├── temperature/     # opsional
│       │   ├── excursion/       # opsional
│       │   ├── delivery/        # opsional
│       │   ├── expiry/          # opsional
│       │   └── csv-export/      # opsional
│       └── index.ts
├── client/
│   └── src/ (pages, components, features, api)
├── tests/                       # tes lintas konfigurasi
└── docs/
    ├── PRD.md
    ├── SRS.pdf (+ SRS.md)
    ├── arsitektur/ARCHITECTURE.md
    ├── planning/{TODO.md, DEVELOPMENT_PLAN.md}
    ├── api/
    └── penggunaan-ai/
```

## 5. Mekanisme variabilitas

### 5.1 File konfigurasi produk

Contoh `configs/products/p2-utd-menengah.json`:

```json
{
  "product": "HemaChain UTD Menengah",
  "facilityType": "UTD",
  "features": {
    "componentTypes": ["PRBC", "FFP"],
    "allocation": "FEFO",
    "donorManagement": true,
    "labTesting": true,
    "fractionation": true,
    "temperatureMonitoring": true,
    "excursionAlert": false,
    "delivery": false,
    "expiryAlert": true,
    "csvExport": false
  },
  "rules": {
    "expiryWarningDays": 7,
    "minDonationIntervalDays": 60
  }
}
```

Produk dipilih saat aplikasi dinyalakan lewat variabel lingkungan:

```
PRODUCT_CONFIG=configs/products/p2-utd-menengah.json
```

### 5.2 Alur startup

```mermaid
sequenceDiagram
    participant App as index.ts
    participant L as Config Loader
    participant V as Validator
    participant R as Module Registry
    App->>L: baca PRODUCT_CONFIG
    L->>V: validasi skema (Zod)
    V->>V: periksa batasan C1..C5 dan grup OR/XOR
    alt tidak valid
        V-->>App: error + nama batasan yang dilanggar
        App->>App: proses berhenti (FR-CFG-01)
    else valid
        V-->>R: daftar fitur aktif
        R->>R: register modul inti
        R->>R: register modul opsional yang dipilih
        R-->>App: aplikasi siap
    end
```

### 5.3 Validator model fitur

Aturan model fitur ditulis sebagai kode di satu tempat (`server/src/config/featureModel.ts`):

| Aturan | Pemeriksaan |
|---|---|
| Grup OR Jenis Komponen | `componentTypes.length >= 1`, nilai ⊆ {PRBC, TC, FFP} |
| Grup XOR Alokasi | `allocation` tepat satu dari `MANUAL` atau `FEFO` |
| C1 | `labTesting → donorManagement` |
| C2 | `fractionation → labTesting` |
| C3 | `excursionAlert → temperatureMonitoring` |
| C4 | `delivery → temperatureMonitoring` |
| C5 | `componentTypes` memuat TC → `temperatureMonitoring` |

Pesan error menyebut ID dan alasan, misalnya: `C2: Fraksionasi membutuhkan Pengujian Laboratorium`.

### 5.4 Antarmuka modul

```ts
export type FeatureId =
  | 'donorManagement' | 'labTesting' | 'fractionation'
  | 'temperatureMonitoring' | 'excursionAlert'
  | 'delivery' | 'expiryAlert' | 'csvExport';

export interface FeatureModule {
  id: FeatureId | 'core';
  register(router: Router, ctx: AppContext): void;   // pasang route
  seed?(ctx: AppContext): Promise<void>;             // data awal (opsional)
}
```

Registry hanya memanggil `register` untuk modul yang aktif. Route modul yang tidak aktif tidak pernah terpasang sehingga otomatis menjawab 404 (FR-CFG-02). Kode modul tidak boleh memeriksa fitur lain dengan `if (config.xxx)`. Interaksi antar fitur dilakukan lewat **titik ekstensi** (event domain internal).

### 5.5 Titik ekstensi (hindari `if` tersebar)

Beberapa fitur memengaruhi perilaku inti. Interaksi dilakukan lewat event internal:

| Event | Dipublikasikan oleh | Dilanggan oleh |
|---|---|---|
| `component.created` | stock, fractionation | expiry (hitung kedaluwarsa), temperature (validasi penempatan) |
| `temperature.excursion` | temperature | excursion (karantina komponen) |
| `request.allocate` | requests | allocation (strategi MANUAL atau FEFO) |
| `bag.tested` | lab | fractionation (kantong LAYAK siap diproses) |

Strategi alokasi diimplementasikan sebagai pola Strategy: modul `allocation` memuat `ManualStrategy` dan `FefoStrategy`, dipilih berdasarkan konfigurasi.

### 5.6 Variabilitas di frontend

Frontend memanggil `GET /api/config` setelah login. Respons berisi fitur aktif dan pengaturan fasilitas. Navigasi, rute, dan komponen fitur ditampilkan hanya jika fitur aktif (FR-CFG-02, FR-CFG-03). Frontend adalah satu bundel untuk semua produk. Pembatasan sebenarnya tetap di server.

## 6. Model data

Satu skema Prisma memuat seluruh tabel domain.

> **Keputusan:** tabel fitur yang tidak dipilih tetap ada di basis data tetapi kosong dan tidak diakses. Ini lebih sederhana dan aman dibanding migrasi bersyarat, dengan konsekuensi skema tidak mencerminkan produk secara persis. NFR-05 dipenuhi di lapisan kode (route dan layanan), bukan di lapisan skema.

| Tabel | Dasar domain | Fitur |
|---|---|---|
| Facility | Fasilitas (UTD/BDRS) | Inti |
| User | Pengguna dan peran | Inti |
| Hospital | RumahSakit | Inti |
| BloodComponent (+ subtipe lewat kolom `type`) | KomponenDarah → PRBC/TC/FFP | Inti |
| ComponentStatusLog | Riwayat perubahan status | Inti |
| BloodRequest, BloodRequestLine | PermintaanRumahSakit | Inti |
| CoolingEquipment | PeralatanPendingin | Pemantauan Suhu |
| TemperatureLog | LogSuhuColdChain | Pemantauan Suhu |
| Donor | Pendonor | Manajemen Donor |
| DonationEvent | KegiatanPendonoran | Manajemen Donor |
| WholeBloodBag | KantongDarahUtuh | Manajemen Donor |
| LabTest | PengujianLaboratorium | Pengujian Lab |
| Shipment, ShipmentItem | Pengiriman | Pengiriman |

Relasi utama: `DonationEvent 1—1 WholeBloodBag`, `WholeBloodBag 1—1..* LabTest`, `WholeBloodBag 1—1..* BloodComponent` (via fraksionasi), `CoolingEquipment 1—0..* TemperatureLog`, `CoolingEquipment 0..1—0..* BloodComponent`, `BloodRequest 1—1..* BloodRequestLine`, `BloodRequestLine 0..1—0..* BloodComponent`.

## 7. API

- Gaya: REST, JSON, awalan `/api`.
- Autentikasi: `Authorization: Bearer <token>` kecuali `POST /api/auth/login`.
- Format error seragam: `{ "error": "KODE_ERROR", "message": "pesan" }` dengan status 400, 401, 403, 404, atau 409.
- Rincian lengkap ditulis di `docs/api/`.

| Area | Endpoint ringkas | Fitur |
|---|---|---|
| Auth/Config | `POST /api/auth/login`, `GET /api/config` | Inti |
| Pengguna | `GET, POST /api/users` | Inti |
| Stok | `GET, POST /api/components`, `POST /api/components/{id}/status` | Inti |
| Permintaan | `GET, POST /api/requests`, `POST /api/requests/{id}/allocate` | Inti |
| Laporan | `GET /api/reports/stock` | Inti |
| Peralatan/suhu | `GET, POST /api/equipment`, `POST /api/equipment/{id}/temperature-logs` | Pemantauan Suhu |
| Donor | `GET, POST /api/donors`, `POST /api/donations` | Manajemen Donor |
| Lab | `POST /api/bags/{id}/tests` | Pengujian Lab |
| Fraksionasi | `POST /api/bags/{id}/fractionate` | Fraksionasi |
| Pengiriman | `GET, POST /api/shipments` | Pengiriman |
| Kedaluwarsa | `GET /api/components/expiring` | Peringatan Kedaluwarsa |
| CSV | `GET /api/reports/export.csv` | Ekspor CSV |

## 8. Keamanan

- Kata sandi di-hash dengan bcrypt, sesi JWT 12 jam, HTTPS di semua deployment (NFR-03).
- RBAC lewat middleware per route, berdasarkan peran pada token (FR-USR-03).
- Validasi semua input dengan Zod; query memakai Prisma (parameterized).
- Rahasia (JWT secret, `DATABASE_URL`) hanya lewat variabel lingkungan, tidak masuk repositori.
- Akun demo hanya untuk data contoh; kata sandi demo ditulis di README.

## 9. Deployment

```mermaid
flowchart LR
    DEV[Developer + OpenCode] -->|push| GH[(GitHub repo)]
    GH --> CI[GitHub Actions: lint + tes]
    CI -->|lulus di main| D1[Deploy P1]
    CI -->|lulus di main| D2[Deploy P2]
    CI -.opsional.-> D3[Deploy P3]

    subgraph Cloud
        D1 --> S1[Service P1 PRODUCT_CONFIG=p1] --> DB1[(PostgreSQL P1)]
        D2 --> S2[Service P2 PRODUCT_CONFIG=p2] --> DB2[(PostgreSQL P2)]
        D3 --> S3[Service P3 PRODUCT_CONFIG=p3] --> DB3[(PostgreSQL P3)]
    end
```

- Tanpa Docker: platform hosting membangun langsung dari repositori GitHub (runtime Node.js). Satu basis kode dipakai semua produk; perbedaan hanya pada variabel `PRODUCT_CONFIG` dan `DATABASE_URL` di tiap service.
- Setiap produk punya basis data sendiri dan URL publik sendiri.
- Server menyajikan bundel frontend yang sudah di-build, sehingga satu service melayani web dan API (tanpa CORS).
- Migrasi Prisma dan seed data contoh berjalan saat start (`prisma migrate deploy`).
- Lokal: PostgreSQL dipasang langsung di komputer; `npm run dev` menjalankan server dan klien. Pindah produk dengan skrip `npm run dev:p1`, `dev:p2`, `dev:p3` atau dengan mengganti `PRODUCT_CONFIG` di `.env`.

## 10. Strategi pengujian

| Tingkat | Alat | Cakupan |
|---|---|---|
| Unit | Vitest | Validator konfigurasi, strategi FEFO, aturan kecocokan golongan, aturan suhu |
| API | Vitest + Supertest | Alur utama tiap modul, RBAC, 404 untuk fitur nonaktif |
| Lintas konfigurasi | Vitest (parameterized) | Menjalankan tes inti untuk P1, P2, P3; tes fitur hanya pada konfigurasi yang memilihnya |
| E2E (opsional) | Playwright | Alur kasus utama per produk live |

Nama tes memuat ID kebutuhan, contoh `describe('FR-ALC-02 alokasi FEFO', ...)`, untuk ketertelusuran (NFR-08).

## 11. Keputusan arsitektur dan trade-off

| No | Keputusan | Alternatif | Alasan |
|---|---|---|---|
| ADR-1 | Monolit modular | Microservices | Waktu singkat, satu deploy per produk |
| ADR-2 | Satu skema DB untuk semua produk | Skema per produk | Sederhana; tabel tak terpakai dibiarkan kosong |
| ADR-3 | Variabilitas runtime lewat konfigurasi | Kompilasi bersyarat | Mudah di-deploy dan diuji |
| ADR-4 | Event internal untuk interaksi fitur | `if` per fitur | Menjaga NFR-05 |
| ADR-5 | Log suhu diisi manual/API | Integrasi sensor | Di luar cakupan |
| ADR-6 | Satu service melayani web dan API | Frontend dan backend terpisah | Hemat layanan cloud, tanpa CORS |

## 12. Hal yang masih perlu diputuskan

- Penyedia cloud final (Render atau Railway) setelah uji deploy kerangka.
- Perlu tidaknya E2E Playwright, bergantung sisa waktu.
- Format ID kode kantong dan komponen (mis. `UTD-2026-000123`).