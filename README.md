# HemaChain

**Lini produk perangkat lunak (software product line) untuk rantai pasok darah transfusi dan manajemen cold chain.**

Satu basis kode menghasilkan beberapa produk dengan memilih fitur lewat file konfigurasi. Proyek ini adalah Tugas 2 mata kuliah Rekayasa Perangkat Lunak Spesifik Domain (RPLSD), kelanjutan dari domain modeling pada Tugas 1.

> Status: dalam pengembangan. Lihat bagian [Status fitur](#status-fitur) untuk apa yang sudah dan belum berjalan.

---

## Kelompok 02

| No | Nama | NIM |
|---|---|---|
| 1 | Agi Abdul Gani | 10223110 |
| 2 | Agnia Amalia | 10223112 |
| 3 | Rendi Fauzi | 10223069 |
| 4 | Abduh Zahid | 10223030 |

Mata kuliah: Rekayasa Perangkat Lunak Spesifik Domain · Batas pengumpulan: 8 Januari 2027, 23.59 WIB

---

## Deskripsi singkat

HemaChain membantu Unit Transfusi Darah (UTD) dan Bank Darah Rumah Sakit (BDRS) mengelola:

- stok komponen darah (PRBC, TC, FFP) beserta status dan masa kedaluwarsanya,
- permintaan komponen darah dari rumah sakit dan alokasinya (manual atau FEFO),
- pemantauan suhu peralatan pendingin dan penyimpangan suhu (cold chain),
- alur donor, uji saring laboratorium, dan fraksionasi darah (khusus produk UTD),
- pengiriman komponen ke rumah sakit.

Fitur-fitur di atas dapat dinyalakan atau dimatikan per produk, sehingga satu kode yang sama melayani fasilitas dengan kebutuhan berbeda.

---

## Produk yang live

| Produk | Nama konfigurasi | File konfigurasi | Link |
|---|---|---|---|
| P1 | HemaChain BDRS Dasar | `configs/products/p1-bdrs-dasar.json` | BELUM TERSEDIA |
| P2 | HemaChain UTD Menengah | `configs/products/p2-utd-menengah.json` | BELUM TERSEDIA |
| P3 (opsional) | HemaChain UTD Lengkap | `configs/products/p3-utd-lengkap.json` | BELUM TERSEDIA |

Ganti "BELUM TERSEDIA" dengan link publik setelah masing-masing produk ter-deploy. Link yang sama juga ditulis di bagian **About** repositori GitHub (satu link di kolom *Website*, link lainnya di kolom *Description*).

### Perbedaan fitur antar produk

| Fitur | P1 BDRS Dasar | P2 UTD Menengah | P3 UTD Lengkap |
|---|:---:|:---:|:---:|
| Inti (pengguna, stok, permintaan, laporan stok) | ✓ | ✓ | ✓ |
| Komponen PRBC | ✓ | ✓ | ✓ |
| Komponen TC | – | – | ✓ |
| Komponen FFP | – | ✓ | ✓ |
| Alokasi manual | ✓ | – | – |
| Alokasi FEFO | – | ✓ | ✓ |
| Manajemen donor | – | ✓ | ✓ |
| Pengujian laboratorium | – | ✓ | ✓ |
| Fraksionasi komponen | – | ✓ | ✓ |
| Pemantauan suhu | ✓ | ✓ | ✓ |
| Peringatan excursion | – | – | ✓ |
| Pengiriman ke RS | – | – | ✓ |
| Peringatan kedaluwarsa | – | ✓ | ✓ |
| Ekspor CSV | – | – | ✓ |

---

## Akun demo

Berlaku untuk semua produk (peran yang tidak relevan pada suatu produk tidak memiliki menu apa pun). Data yang ada hanya data contoh, bukan data pendonor atau pasien sungguhan.

| Peran | Email | Kata sandi | Tersedia di |
|---|---|---|---|
| ADMIN | admin@hemachain.test | `Demo12345!` | Semua produk |
| STOCK_OFFICER | stok@hemachain.test | `Demo12345!` | Semua produk |
| HOSPITAL_STAFF | rs@hemachain.test | `Demo12345!` | Semua produk |
| DONOR_OFFICER | donor@hemachain.test | `Demo12345!` | P2, P3 |
| LAB_OFFICER | lab@hemachain.test | `Demo12345!` | P2, P3 |

> Samakan tabel ini dengan data seed (`npm run db:seed`). Jangan memakai kata sandi yang dipakai di tempat lain.

---

## Menjalankan secara lokal

### Prasyarat

- Node.js sesuai versi di berkas `.nvmrc`
- npm (bawaan Node.js)
- PostgreSQL terpasang di komputer
- Git

Tidak memerlukan Docker.

### Langkah

Contoh di bawah untuk Windows (Command Prompt). Di macOS/Linux ganti `copy` dengan `cp`.

```bat
git clone https://github.com/USERNAME/hemachain.git
cd hemachain
npm install
copy .env.example .env
```

1. Buat dua basis data PostgreSQL: `hemachain_dev` dan `hemachain_test`.
2. Edit `.env`: isi `DATABASE_URL` (mengarah ke `hemachain_dev`) dan `JWT_SECRET` (string acak panjang).
3. Siapkan basis data dan data contoh:

```bat
npm run db:migrate
npm run db:seed
```

4. Jalankan aplikasi:

```bat
npm run dev
```

Aplikasi dapat dibuka di `http://localhost:3000` (atau port yang diatur di `.env`).

### Variabel lingkungan

| Variabel | Fungsi |
|---|---|
| `NODE_ENV` | Mode aplikasi (`development` atau `production`) |
| `PORT` | Port server |
| `DATABASE_URL` | Koneksi PostgreSQL |
| `JWT_SECRET` | Kunci penanda token sesi |
| `PRODUCT_CONFIG` | Path file konfigurasi produk yang dipakai |
| `SEED_DEMO_DATA` | `true` untuk mengisi data contoh saat start |

---

## Mengganti konfigurasi produk

Semua produk berasal dari satu basis kode. Perbedaannya hanya pada file konfigurasi di `configs/products/`.

**Cara 1: skrip siap pakai**

```bat
npm run dev:p1
npm run dev:p2
npm run dev:p3
```

**Cara 2: ubah `.env`**

```
PRODUCT_CONFIG=configs/products/p2-utd-menengah.json
```

Lalu jalankan ulang `npm run dev`.

Saat dinyalakan, aplikasi memvalidasi konfigurasi terhadap model fitur. Jika ada batasan yang dilanggar, aplikasi berhenti dan menyebutkan batasannya, misalnya `C2: Fraksionasi membutuhkan Pengujian Laboratorium`. Menu dan endpoint milik fitur yang tidak dipilih tidak muncul (API menjawab 404).

Contoh bentuk file konfigurasi:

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
  }
}
```

---

## Perintah yang tersedia

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server dan klien (pengembangan) |
| `npm run dev:p1` / `dev:p2` / `dev:p3` | Menjalankan dengan konfigurasi produk tertentu |
| `npm run build` | Build klien dan server |
| `npm run start:prod` | Migrasi, seed, lalu jalankan server (dipakai hosting) |
| `npm run lint` | Memeriksa gaya kode |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm run test` | Menjalankan semua tes |
| `npm run db:migrate` | Menjalankan migrasi basis data |
| `npm run db:seed` | Mengisi data contoh dan akun demo |

---

## Teknologi

TypeScript · Node.js · Express · Prisma · PostgreSQL · React · Vite · Tailwind CSS · Vitest · GitHub Actions

Rincian dan alasan pemilihan ada di [`docs/arsitektur/`](docs/arsitektur/).

---

## Isi folder `docs/`

| Dokumen | Isi |
|---|---|
| [`docs/SRS.pdf`](docs/SRS.pdf) | Spesifikasi kebutuhan perangkat lunak (SRS) lengkap, sesuai template |
| [`docs/PRD.md`](docs/PRD.md) | Product Requirements Document |
| [`docs/arsitektur/ARCHITECTURE.md`](docs/arsitektur/ARCHITECTURE.md) | Arsitektur komponen, deployment, dan mekanisme variabilitas |
| [`docs/arsitektur/TECH_STANDARDS.md`](docs/arsitektur/TECH_STANDARDS.md) | Ketentuan penggunaan teknologi dan konvensi kode |
| [`docs/planning/DEVELOPMENT_PLAN.md`](docs/planning/DEVELOPMENT_PLAN.md) | Rencana iterasi dan pembagian tugas |
| [`docs/planning/TODO.md`](docs/planning/TODO.md) | Daftar tugas dan progres |
| [`docs/api/`](docs/api/) | Dokumentasi API |
| [`docs/penggunaan-ai/`](docs/penggunaan-ai/) | Proses penggunaan AI (model, harness, prompt, verifikasi, refleksi) |

---

## Status fitur

Perbarui tabel ini seiring progres. Isi kolom status dengan: **Selesai**, **Sebagian**, atau **Belum dikerjakan**.

| Fitur | ID kebutuhan | Status |
|---|---|---|
| Pengguna dan akses | FR-USR-01 s.d. 03 | Belum dikerjakan |
| Konfigurasi produk | FR-CFG-01 s.d. 03 | Belum dikerjakan |
| Stok komponen darah | FR-STK-01 s.d. 04 | Belum dikerjakan |
| Permintaan rumah sakit | FR-REQ-01 s.d. 03 | Belum dikerjakan |
| Laporan stok | FR-RPT-01 | Belum dikerjakan |
| Jenis komponen (OR) | FR-CMP-01 | Belum dikerjakan |
| Alokasi manual/FEFO (XOR) | FR-ALC-01, 02 | Belum dikerjakan |
| Pemantauan suhu | FR-TMP-01 s.d. 03 | Belum dikerjakan |
| Peringatan excursion | FR-EXC-01 | Belum dikerjakan |
| Peringatan kedaluwarsa | FR-EXP-01, 02 | Belum dikerjakan |
| Manajemen donor | FR-DON-01 s.d. 03 | Belum dikerjakan |
| Pengujian laboratorium | FR-LAB-01, 02 | Belum dikerjakan |
| Fraksionasi komponen | FR-FRK-01 | Belum dikerjakan |
| Pengiriman ke RS | FR-DST-01, 02 | Belum dikerjakan |
| Ekspor CSV | FR-CSV-01 | Belum dikerjakan |

Kebutuhan yang tidak sempat dikerjakan juga ditandai di `docs/SRS.pdf`.

---

## Keterlacakan dan kontribusi

- ID kebutuhan (mis. `FR-ALC-02`) muncul di nama tes, issue, dan pesan commit, sehingga setiap kebutuhan dapat dilacak ke implementasinya. Contoh commit: `feat(FR-ALC-02): alokasi FEFO untuk permintaan`.
- Pembagian irisan fitur per anggota ada di [`docs/planning/DEVELOPMENT_PLAN.md`](docs/planning/DEVELOPMENT_PLAN.md). Kontribusi setiap anggota dapat dilihat di riwayat commit.

---

## Penggunaan AI

Pengerjaan dibantu AI Agent (OpenCode dengan model yang tersedia di dalamnya) untuk menulis SRS dan kode. Model, harness, prompt utama, catatan bagian yang dihasilkan AI dan yang direvisi kelompok, serta refleksi, ada di [`docs/penggunaan-ai/`](docs/penggunaan-ai/).

---

## Catatan

- Data yang ditampilkan hanyalah data contoh. Aplikasi ini adalah proyek perkuliahan dan **tidak dimaksudkan untuk dipakai dalam pelayanan transfusi sungguhan**.
- Nilai domain (masa simpan, rentang suhu, interval donor) bersifat konfigurasi bawaan dan perlu diverifikasi terhadap sumber resmi sebelum digunakan di luar konteks perkuliahan.