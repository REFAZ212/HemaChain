# Ketentuan Penggunaan Teknologi HemaChain

Versi 0.1 · 21 Desember 2026 · Kelompok 02 RPLSD

Dokumen ini mengunci pilihan teknologi dan konvensi kerja agar kode dari empat anggota dan agen AI (OpenCode) **seragam**. Jika bertentangan dengan bagian 3 [ARCHITECTURE.md](ARCHITECTURE.md), dokumen ini yang berlaku, dan ARCHITECTURE diperbarui.

Cara memakai:
- Anggota tim: baca sekali, rujuk saat ragu, ubah hanya lewat PR (lihat bagian 17).
- OpenCode: ringkasan wajibnya ada di `AGENTS.md` (bagian 15). Dokumen ini adalah sumber lengkapnya.

---

## 1. Prinsip

1. **Satu cara untuk satu hal.** Satu package manager, satu pustaka validasi, satu format error. Jangan ada dua pustaka untuk tujuan yang sama.
2. **Membosankan itu bagus.** Pilih teknologi populer dan terdokumentasi baik karena agen AI paling andal pada teknologi seperti itu.
3. **Versi dikunci.** Kode dan dokumen harus sesuai versi yang benar-benar terpasang, bukan versi dari ingatan.
4. **Domain dulu.** Nama di kode mengikuti istilah domain (bagian 6).
5. **Sederhana dulu.** Waktu kurang dari tiga minggu. Tambah dependensi hanya jika benar-benar menghemat waktu.

## 2. Keputusan teknologi (dikunci)

| Area | Keputusan | Catatan |
|---|---|---|
| Bahasa | TypeScript (mode `strict`) di server dan klien | Tanpa JavaScript murni di `src/` |
| Runtime | Node.js **LTS yang masih didukung** | Lihat catatan versi di bawah |
| Package manager | **npm** dengan npm workspaces | Satu `package-lock.json` di akar; dilarang memakai yarn atau pnpm |
| Backend | Express 5 | Error pada handler async ditangani otomatis |
| ORM dan DB | Prisma + PostgreSQL | Hanya lewat Prisma Client; tanpa SQL mentah kecuali terpaksa |
| Validasi | Zod | Untuk konfigurasi, request, dan variabel lingkungan |
| Autentikasi | JWT + `bcryptjs` | `bcryptjs` murni JS, menghindari masalah kompilasi native di Windows |
| Frontend | React + Vite + Tailwind CSS | Komponen fungsional dan hooks saja |
| Routing klien | React Router | |
| Data klien | TanStack Query | Semua panggilan API lewat satu lapisan `api/` |
| Formulir | React Hook Form + Zod | |
| Pengujian | Vitest + Supertest | Playwright hanya jika sisa waktu |
| Kualitas kode | ESLint + Prettier | Satu konfigurasi di akar |
| Runtime lokal dan cloud | Node.js + PostgreSQL langsung, **tanpa Docker** | Keputusan tim; hosting membangun dari GitHub |
| CI/CD | GitHub Actions | |
| Hosting | Render atau Railway | Putuskan di Fase 0 setelah uji deploy |

### Catatan versi (wajib dicek di Fase 0)

- **Jangan memakai Node.js 20.** Versi 20 sudah mencapai akhir masa dukungan pada 2026 (sebelumnya tercantum di contoh template). Pakai Node.js LTS terbaru yang didukung penyedia hosting (22 atau 24; cek di situs resmi dan di penyedia cloud). Kunci dengan `.nvmrc` dan `"engines"` di `package.json`.
- **PostgreSQL:** pakai versi terbaru yang ditawarkan penyedia cloud (disarankan 16 atau lebih baru). Usahakan versi PostgreSQL lokal satu mayor dengan versi di cloud.
- **Versi pustaka:** pasang versi stabil terbaru saat Fase 0, lalu biarkan terkunci lewat `package-lock.json`. **Catat versi aktual** pada tabel di bagian 18. Dilarang meng-upgrade mayor di tengah proyek tanpa persetujuan tim.
- Prisma, Tailwind, Zod, dan React Router pernah berubah cara konfigurasi dan API-nya antar versi mayor. Agen AI sering menulis kode untuk versi lama. Karena itu OpenCode **wajib membaca dokumentasi resmi versi yang terpasang** sebelum menulis konfigurasi untuk pustaka tersebut (bagian 15).

## 3. Lingkungan pengembangan (Windows)

Seluruh anggota memakai konfigurasi yang sama:

| Alat | Ketentuan |
|---|---|
| Node.js | Versi sama dengan `.nvmrc`; kelola dengan nvm-windows atau pemasang resmi |
| Git | Pasang dengan pengaturan akhir baris LF (lihat `.gitattributes`) |
| PostgreSQL (lokal) | Pasang langsung (pemasang resmi atau lewat Laragon bila tersedia); buat dua basis data per anggota: `hemachain_dev` dan `hemachain_test`. Cadangan: basis data PostgreSQL gratis di cloud, **satu per anggota**, bukan satu bersama |
| Editor | VS Code dengan ekstensi ESLint, Prettier, Prisma, dan EditorConfig |
| Terminal | Perintah di dokumen ditulis dalam format yang bekerja di CMD dan PowerShell; skrip npm harus lintas platform |

Aturan lintas platform:
- Skrip di `package.json` **tidak boleh** memakai sintaks khusus bash (`export VAR=...`, `rm -rf`). Gunakan `cross-env` dan `rimraf` bila perlu.
- Semua file teks memakai akhir baris **LF** dan UTF-8 (paksa lewat `.gitattributes` dan `.editorconfig`).
- Jangan menaruh proyek di jalur yang mengandung spasi atau mengandalkan huruf besar/kecil pada nama file; di Linux (cloud) hal ini berbeda dari Windows.
- Laragon boleh dipakai sebagai alat bantu lokal, tetapi **proyek tidak boleh bergantung padanya**. Sumber kebenaran adalah skrip npm dan `.env`.

## 4. Struktur repositori dan skrip

```
hemachain/
├── package.json            # workspaces: ["server", "client"], skrip akar
├── package-lock.json
├── .nvmrc
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .env.example            # dikomit; .env TIDAK dikomit
├── eslint.config.js
├── prettier.config.js
├── AGENTS.md
├── README.md
├── configs/products/*.json
├── server/                 # paket backend
├── client/                 # paket frontend
├── tests/                  # tes lintas konfigurasi
└── docs/
```

Skrip akar (nama baku, semua anggota memakai nama yang sama):

| Skrip | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server dan klien mode pengembangan dengan `PRODUCT_CONFIG` dari `.env` |
| `npm run dev:p1`, `dev:p2`, `dev:p3` | Sama seperti `dev`, tetapi memaksa konfigurasi produk P1, P2, atau P3 (memakai `cross-env`) |
| `npm run start:prod` | Migrasi + seed + jalankan server (dipakai platform hosting) |
| `npm run build` | Build klien dan server |
| `npm run start` | Menjalankan hasil build (dipakai di produksi) |
| `npm run lint` | ESLint untuk semua paket |
| `npm run format` | Prettier |
| `npm run typecheck` | `tsc --noEmit` semua paket |
| `npm run test` | Semua tes |
| `npm run db:migrate` | Migrasi Prisma (pengembangan) |
| `npm run db:seed` | Mengisi data contoh dan akun demo |

## 5. Bahasa dan penamaan

| Hal | Ketentuan |
|---|---|
| Kode (nama variabel, fungsi, kelas, tabel, API, enum) | **Bahasa Inggris** |
| Teks yang dilihat pengguna (label, pesan, tombol) | **Bahasa Indonesia** |
| Dokumen (`docs/`, README) | Bahasa Indonesia, istilah teknis boleh Inggris |
| Komentar kode | Singkat, Inggris atau Indonesia, tetapi konsisten per file; jelaskan *mengapa*, bukan *apa* |

| Objek | Gaya | Contoh |
|---|---|---|
| File server dan klien (bukan komponen) | `kebab-case.ts` | `blood-request.service.ts` |
| Komponen React | `PascalCase.tsx` | `ComponentTable.tsx` |
| Variabel dan fungsi | `camelCase` | `allocateComponents` |
| Tipe, kelas, model Prisma | `PascalCase` | `BloodComponent` |
| Konstanta dan nilai enum | `UPPER_SNAKE_CASE` | `QUARANTINED` |
| Endpoint API | `kebab-case`, kata benda jamak | `/api/blood-requests` |
| Kunci JSON | `camelCase` | `expiresAt` |
| Cabang Git | `feat/<ID>-<ringkas>` | `feat/FR-ALC-02-fefo` |
| Variabel lingkungan | `UPPER_SNAKE_CASE` | `PRODUCT_CONFIG` |

## 6. Kamus istilah domain → kode

Nama di kode **harus** memakai tabel ini. Dilarang membuat sinonim.

| Istilah domain (Tugas 1) | Nama di kode |
|---|---|
| Fasilitas (UTD atau BDRS) | `Facility` |
| Pendonor | `Donor` |
| KegiatanPendonoran | `DonationEvent` |
| KantongDarahUtuh | `WholeBloodBag` |
| PengujianLaboratorium | `LabTest` |
| KomponenDarah | `BloodComponent` |
| PRBC, TC, FFP | `PRBC`, `TC`, `FFP` (nilai enum `ComponentType`) |
| PeralatanPendingin | `CoolingEquipment` |
| LogSuhuColdChain | `TemperatureLog` |
| RumahSakit | `Hospital` |
| PermintaanRumahSakit | `BloodRequest` (baris: `BloodRequestLine`) |
| Pengiriman | `Shipment` (baris: `ShipmentItem`) |
| Pengguna | `User` |
| Riwayat status | `ComponentStatusLog` |

Enum baku:

| Enum | Nilai |
|---|---|
| `ComponentType` | `PRBC`, `TC`, `FFP` |
| `ComponentStatus` | `AVAILABLE`, `QUARANTINED`, `ALLOCATED`, `DISTRIBUTED`, `EXPIRED`, `DISCARDED` |
| `BloodGroup` | `A`, `B`, `AB`, `O` |
| `Rhesus` | `POSITIVE`, `NEGATIVE` |
| `RequestStatus` | `NEW`, `PARTIALLY_FULFILLED`, `FULFILLED`, `CANCELLED` |
| `Urgency` | `ROUTINE`, `URGENT`, `EMERGENCY` |
| `BagEligibility` | `PENDING`, `ELIGIBLE`, `NOT_ELIGIBLE` |
| `Role` | `ADMIN`, `STOCK_OFFICER`, `HOSPITAL_STAFF`, `DONOR_OFFICER`, `LAB_OFFICER` |
| `ShipmentStatus` | `PREPARING`, `IN_TRANSIT`, `RECEIVED`, `CANCELLED` |

ID fitur di konfigurasi: `componentTypes`, `allocation` (`MANUAL` atau `FEFO`), `donorManagement`, `labTesting`, `fractionation`, `temperatureMonitoring`, `excursionAlert`, `delivery`, `expiryAlert`, `csvExport`.

## 7. TypeScript

- `strict: true`, tanpa `any` (gunakan `unknown` lalu persempit). Pengecualian harus diberi komentar alasan.
- Modul ES (`"type": "module"`) di server dan klien. Putuskan dan tulis konfigurasi tsconfig di Fase 0, lalu jangan diubah.
- Impor memakai alias yang sama di seluruh paket (mis. `@/` untuk `src/`).
- Tipe dibagi antar server dan klien lewat kontrak API yang ditulis di `docs/api/` serta skema Zod. Jangan menyalin-tempel tipe yang sama secara manual ke banyak tempat bila bisa diturunkan dari skema.
- Satu fungsi satu tugas; hindari file lebih dari ±300 baris.

## 8. Standar backend

### 8.1 Struktur modul

```
server/src/modules/<nama-modul>/
├── <nama>.routes.ts      # pasang route + RBAC + validasi
├── <nama>.controller.ts  # tipis: ambil input, panggil service, kirim respons
├── <nama>.service.ts     # logika domain dan transaksi
├── <nama>.schemas.ts     # skema Zod request/response
├── <nama>.test.ts        # tes (nama memuat ID kebutuhan)
└── index.ts              # mengekspor FeatureModule
```

Alur: **route → controller → service → Prisma**. Controller tidak boleh memanggil Prisma. Service tidak boleh mengakses objek `req`/`res`.

### 8.2 API

| Hal | Ketentuan |
|---|---|
| Awalan | `/api` |
| Format | JSON; tanggal ISO 8601 dalam UTC (`2027-01-02T08:30:00.000Z`) |
| Autentikasi | Header `Authorization: Bearer <token>`, kecuali login |
| Status sukses | 200, 201 (dibuat), 204 (tanpa isi) |
| Daftar | Dukung `?page=&pageSize=`; respons `{ "data": [...], "page": 1, "pageSize": 20, "total": 134 }` |
| Item tunggal | `{ "data": { ... } }` |
| Kesehatan | `GET /api/health` mengembalikan 200 tanpa autentikasi (untuk platform hosting) |

### 8.3 Format error (baku)

```json
{ "error": "BAG_NOT_ELIGIBLE", "message": "Kantong belum lolos uji saring" }
```

| Status | Kapan |
|---|---|
| 400 | Input tidak valid atau aturan domain dilanggar |
| 401 | Belum login atau token tidak valid |
| 403 | Peran tidak berhak |
| 404 | Data atau **fitur nonaktif** tidak ditemukan |
| 409 | Konflik status (mis. komponen sudah dialokasikan) |

Kode error `UPPER_SNAKE_CASE`, pesan dalam Bahasa Indonesia. Semua kesalahan dilempar sebagai `AppError(status, code, message)` dan ditangkap satu *error handler* global; jangan membuat format error sendiri.

### 8.4 Basis data

- Satu skema Prisma. Model `PascalCase` tunggal, kolom `camelCase`, dipetakan ke tabel `snake_case` jamak lewat `@@map`.
- Primary key `Int @id @default(autoincrement())`. Kode yang terbaca manusia (nomor kantong, nomor komponen) disimpan di kolom `code` yang unik.
- Waktu disimpan dalam UTC (`DateTime`); tampilan di klien memakai zona `Asia/Jakarta`.
- Suhu dan volume: `Float`, dibulatkan 1 desimal pada batas API.
- Operasi yang mengubah beberapa baris (alokasi, fraksionasi, pengiriman) **wajib** dalam `prisma.$transaction`.
- Migrasi dibuat lewat `prisma migrate`; **jangan** mengedit migrasi yang sudah digabung ke `main`.
- Seed harus idempoten dan hanya membuat data contoh, tidak pernah data pendonor atau pasien nyata.

### 8.5 Keamanan

- Kata sandi: `bcryptjs`; token JWT berlaku 12 jam; rahasia hanya dari variabel lingkungan.
- RBAC lewat middleware `requireRole(...)` di route, bukan di dalam service.
- Token disimpan klien di memori (state) dengan cadangan `localStorage` bila perlu; ini dapat diterima untuk proyek kuliah dan dicatat sebagai keterbatasan.
- Semua input divalidasi Zod sebelum menyentuh service. Jangan mengembalikan `passwordHash` pada respons apa pun.
- Jangan mencatat (log) kata sandi, token, atau data pendonor lengkap.

### 8.6 Proses berkala

**Tidak ada cron atau worker.** Layanan gratis sering tertidur saat idle, sehingga tugas terjadwal tidak andal. Hal yang tampak otomatis (mis. komponen kedaluwarsa) dihitung **saat dibaca**: status efektif diturunkan dari `expiresAt` pada query, dan perubahan status disimpan saat ada akses relevan atau lewat endpoint eksplisit.

## 9. Aturan variabilitas (inti lini produk)

1. Satu-satunya tempat yang boleh membaca konfigurasi fitur adalah `server/src/config/` dan registry modul.
2. Kode di `modules/<fitur>` **tidak boleh** memeriksa fitur lain dengan `if (config.xxx)`. Interaksi antar fitur lewat **event domain internal** (`EventEmitter` terbungkus tipe) atau titik ekstensi di `core/`.
3. Fitur tidak aktif → route tidak terpasang (404). Jangan "pasang lalu tolak".
4. Dilarang menduplikasi kode untuk produk berbeda. Perbedaan produk hanya di `configs/products/*.json`.
5. Semua batasan model fitur (OR/XOR dan C1–C5) hanya ditulis di `config/featureModel.ts`.
6. Setiap fitur variabel punya tes yang membuktikan (a) berfungsi ketika aktif dan (b) tidak ada ketika nonaktif.

## 10. Standar frontend

| Hal | Ketentuan |
|---|---|
| Struktur | `src/pages`, `src/features/<fitur>`, `src/components` (umum), `src/api`, `src/hooks`, `src/lib` |
| Komponen | Fungsional + hooks; satu komponen satu file; props bertipe |
| Panggilan API | Hanya lewat `src/api/*` dan TanStack Query; dilarang `fetch` langsung di komponen |
| Gating fitur | Satu komponen `<FeatureGate feature="...">` dan hook `useConfig()` dari `GET /api/config`; dilarang memeriksa konfigurasi dengan cara lain |
| Gaya | Tailwind saja; **tanpa** pustaka komponen UI tambahan. Komponen dasar (Button, Input, Table, Modal) dibuat sekali di `components/` |
| Formulir | React Hook Form + Zod |
| Responsif | Diuji pada 360 px dan 1280 px (NFR-02) |
| Teks UI | Bahasa Indonesia; kumpulkan label berulang di satu berkas konstanta |
| Aksesibilitas dasar | Label pada input, kontras cukup, tombol dapat difokus |
| Status | Selalu tangani kondisi memuat, kosong, dan galat |

## 11. Pengujian

| Tingkat | Alat | Aturan |
|---|---|---|
| Unit | Vitest | Validator konfigurasi, strategi FEFO, aturan kecocokan golongan/rhesus, rentang suhu |
| API | Vitest + Supertest | Alur utama tiap modul, RBAC, 404 fitur nonaktif |
| Lintas konfigurasi | Vitest terparameter | Tes inti dijalankan untuk P1, P2, P3; tes fitur hanya di konfigurasi yang memilihnya |
| E2E | Playwright (opsional) | Alur utama produk live |

- Nama tes **wajib** memuat ID kebutuhan: `describe('FR-ALC-02 alokasi FEFO', ...)`.
- Tes API memakai basis data PostgreSQL terpisah (basis data `hemachain_test` lokal), bukan basis data pengembangan; reset sebelum tes.
- Tes tidak boleh bergantung pada urutan eksekusi atau jam sistem (inject waktu bila perlu).
- Target: setiap kebutuhan Must punya minimal satu tes; cakupan logika inti ≥ 60% (NFR-06).

## 12. Git dan kolaborasi

| Hal | Ketentuan |
|---|---|
| Cabang | `main` (stabil, memicu deploy), `dev` (integrasi), `feat/*`, `fix/*`, `docs/*` |
| PR | Ke `dev`; ditinjau minimal satu anggota lain; CI harus hijau |
| Commit | `tipe(ID): ringkasan`, tipe: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`, `ci` |
| Ukuran | PR kecil, satu tujuan; hindari PR di atas ±400 baris |
| Penulis | Setiap anggota memakai nama dan email yang terhubung ke akun GitHub-nya sendiri |
| Dilarang | Push langsung ke `main` setelah Fase 2, force push ke cabang bersama, komit `.env`, `node_modules`, atau berkas build |
| Commit oleh agen | Boleh, tetapi anggota yang menjalankan agen bertanggung jawab atas isinya dan namanya yang tercatat |

Contoh: `feat(FR-TMP-02): catat log suhu dan tandai penyimpangan`.

## 13. CI/CD dan deployment

CI pada setiap PR dan push ke `dev`/`main`: instal (`npm ci`) → `lint` → `typecheck` → `test` → `build`. Deploy hanya dari `main` setelah CI hijau.

Tanpa Docker. Platform hosting (Render atau Railway) membangun langsung dari repositori GitHub dengan runtime Node.js:

- Perintah build di platform: `npm ci && npm run build` (build mencakup `prisma generate`, build klien, dan kompilasi server).
- Perintah start di platform: `npm run start:prod`, yang menjalankan `prisma migrate deploy`, seed (jika `SEED_DEMO_DATA=true`), lalu server.
- Versi Node di platform diset sama dengan `.nvmrc` (lewat variabel atau pengaturan platform).
- Satu repositori untuk semua produk; **satu service per produk** dengan variabel `PRODUCT_CONFIG` dan `DATABASE_URL` sendiri. Setiap service punya basis data PostgreSQL sendiri.
- Server menyajikan klien yang sudah di-build, sehingga satu service melayani web dan API.
- Port dibaca dari `PORT`; `GET /api/health` dipakai sebagai health check.
- Cek apakah paket gratis platform membatasi masa aktif basis data atau menidurkan service saat idle; catat hasilnya di `docs/arsitektur/`.

Variabel lingkungan baku (semua divalidasi Zod saat startup):

| Variabel | Fungsi | Contoh |
|---|---|---|
| `NODE_ENV` | Mode | `production` |
| `PORT` | Port server | `3000` |
| `DATABASE_URL` | Koneksi PostgreSQL | dari penyedia cloud |
| `JWT_SECRET` | Kunci penanda token | string acak panjang |
| `PRODUCT_CONFIG` | Berkas konfigurasi produk | `configs/products/p2-utd-menengah.json` |
| `SEED_DEMO_DATA` | Isi data contoh | `true` |

`.env.example` memuat semua nama variabel tanpa nilai rahasia.

## 14. Dependensi

- **Daftar putih awal:** express, prisma dan `@prisma/client`, zod, jsonwebtoken, bcryptjs, pino (log, opsional), cors (hanya mode dev), react, react-dom, react-router, @tanstack/react-query, react-hook-form, tailwindcss, vite, vitest, supertest, eslint, prettier, tsx, cross-env, rimraf.
- Menambah dependensi di luar daftar: sebutkan alasan dan alternatif yang dipertimbangkan di deskripsi PR, dan perbarui daftar ini.
- Hindari dependensi yang butuh kompilasi native (sering bermasalah di Windows).
- Pilih pustaka yang aktif dirawat; jangan menambah pustaka hanya untuk satu fungsi kecil.
- Jalankan `npm audit` sebelum rilis dan perbaiki yang berisiko tinggi bila murah.

## 15. Ketentuan untuk OpenCode (masuk ke `AGENTS.md`)

Ringkasan untuk agen. Salin intinya ke `AGENTS.md`.

1. **Baca dulu** `docs/arsitektur/TECH_STANDARDS.md`, `ARCHITECTURE.md`, dan PRD sebelum menulis kode.
2. **Versi dulu, baru kode.** Periksa `package.json` dan `package-lock.json` untuk versi terpasang, dan baca dokumentasi resmi versi itu sebelum menulis konfigurasi Prisma, Tailwind, Zod, atau React Router. Jangan menulis dari ingatan.
3. **Satu tugas per sesi**, mengacu pada satu atau beberapa ID kebutuhan (mis. FR-ALC-02). Jangan mengerjakan fitur lain.
4. **Satu basis kode.** Dilarang membuat salinan kode per produk. Fitur opsional hanya di `modules/<fitur>` dan dipasang lewat registry.
5. Dilarang `if (config.features.x)` di luar `config/` dan registry. Pakai event atau titik ekstensi.
6. Ikuti kamus istilah (bagian 6), format error (8.3), dan struktur modul (8.1).
7. Tulis tes dengan ID kebutuhan di nama, dan jalankan `npm run lint`, `typecheck`, dan `test` sebelum menyatakan selesai.
8. Jangan menambah dependensi tanpa persetujuan; jangan meng-upgrade versi mayor.
9. Jangan menjalankan perintah destruktif (hapus basis data, `git push --force`, hapus folder) tanpa konfirmasi manusia. Jangan menyentuh `.env` atau mengomit rahasia.
10. Jangan mengarang fakta domain (angka suhu, masa simpan, aturan donor). Ambil dari konfigurasi atau dokumen PRD/SRS; jika tidak ada, tandai sebagai asumsi dan tanyakan.
11. Setelah selesai: ringkas apa yang diubah, file yang disentuh, dan hal yang belum teruji.
12. Prompt penting dicatat manusia di `docs/penggunaan-ai/prompts/`.

## 16. Larangan ringkas

- Menyalin kode per produk atau cabang per produk.
- Menyimpan rahasia, `.env`, atau data sungguhan di repositori.
- Menggunakan yarn atau pnpm, atau mengubah package manager.
- Memakai `any` tanpa alasan, `console.log` sisa debug, atau kode mati.
- Menaruh logika domain di controller atau di komponen React.
- Menghitung data penting di klien tanpa validasi di server.
- Mengedit migrasi yang sudah digabung.
- Mengabaikan CI merah.
- Memakai `npm install` di CI (pakai `npm ci`).

## 17. Perubahan terhadap dokumen ini

Ubah lewat PR dengan label `tech-standards`, jelaskan alasannya, dan minta persetujuan seluruh anggota. Setelah Fase 2, perubahan teknologi hanya untuk memperbaiki masalah yang menghambat.

## 18. Catatan versi aktual (diisi di Fase 0)

| Komponen | Versi terpasang | Tanggal dicek |
|---|---|---|
| Node.js | 24.4.0 | 2026-12-31 |
| npm | 11.7.0 | 2026-12-31 |
| PostgreSQL (lokal/cloud) | 17 lokal terdeteksi (binary belum tersedia di PATH; target cloud 16+) | 2026-12-31 |
| TypeScript | 5.9.3 | 2026-12-31 |
| Express | 5.3.0 | 2026-12-31 |
| Prisma | 6.19.3 | 2026-12-31 |
| Zod | 3.25.76 | 2026-12-31 |
| React | 19.3.1 | 2026-12-31 |
| Vite | 7.3.8 | 2026-12-31 |
| Tailwind CSS | 4.3.5 | 2026-12-31 |
| Vitest | 3.2.7 | 2026-12-31 |

## Lampiran A: berkas konfigurasi dasar

`.editorconfig`

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true
```

`.gitattributes`

```
* text=auto eol=lf
*.png binary
*.jpg binary
```

`.gitignore` (inti)

```
node_modules/
dist/
build/
.env
.env.*
!.env.example
*.log
coverage/
.vscode/*
!.vscode/extensions.json
```

`.env.example`

```
NODE_ENV=development
PORT=3000
DATABASE_URL=
JWT_SECRET=
PRODUCT_CONFIG=configs/products/p1-bdrs-dasar.json
SEED_DEMO_DATA=true
```

`prettier.config.js`

```js
export default {
  singleQuote: true,
  semi: true,
  trailingComma: 'all',
  printWidth: 100,
};
```
