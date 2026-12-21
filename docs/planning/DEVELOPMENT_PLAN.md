# Rencana Pengembangan HemaChain

Versi 0.1 · 21 Desember 2026 · Kelompok 02 RPLSD

Rencana ini menjabarkan **bagaimana dan kapan** PRD dikerjakan. Daftar tugas rinci ada di [TODO.md](TODO.md), dan arsitektur di [ARCHITECTURE.md](../arsitektur/ARCHITECTURE.md).

## 1. Ringkasan

| Item | Nilai |
|---|---|
| Mulai | Senin, 21 Desember 2026 |
| Batas pengumpulan | Jumat, 8 Januari 2027, 23.59 WIB |
| Target kirim | Kamis, 7 Januari 2027 (menyisakan satu hari cadangan) |
| Durasi kerja | ±18 hari, dibagi menjadi 6 fase |
| Tim | 4 orang, pembagian per irisan fitur |
| Alat AI | OpenCode dengan model yang tersedia di dalamnya |
| Target minimum | FR Inti, ≥ 3 fitur variabel, P1 dan P2 live, SRS PDF, dokumentasi lengkap |

## 2. Strategi

1. **Deploy sejak hari pertama.** Kerangka kosong sudah live di Fase 0, sehingga risiko cloud ketahuan lebih awal.
2. **Vertical slice.** Setiap fitur dikerjakan dari basis data sampai layar, bukan per lapisan.
3. **Inti dulu, variasi sesudahnya.** Variasi baru ditambah setelah mekanisme konfigurasi terbukti.
4. **Dokumen berjalan seiring kode.** SRS dan dokumentasi AI dicicil, bukan dikebut di akhir.
5. **Cakupan dapat dipangkas, kualitas syarat wajib tidak.** Lihat aturan pemangkasan.

## 3. Jadwal fase

| Fase | Tanggal | Fokus | Hasil akhir fase |
|---|---|---|---|
| 0 | Sen 21 – Rab 23 Des | Persiapan | Repo, struktur, CI, kerangka ter-deploy, model fitur disepakati, kerangka SRS |
| 1 | Kam 24 – Ming 27 Des | Fondasi dan inti | Config validator, auth, stok, permintaan, laporan; inti berjalan |
| 2 | Sen 28 – Kam 31 Des | Fitur variabel utama | OR komponen, XOR alokasi, pemantauan suhu, kedaluwarsa; **P1 live** |
| 3 | Jum 1 – Ming 3 Jan | Donor → lab → fraksionasi | Alur donor lengkap; **P2 live** |
| 4 | Sen 4 – Rab 6 Jan | Tambahan, tes, dokumen | Excursion, pengiriman, CSV (jika sempat); SRS PDF; docs lengkap |
| 5 | Kam 7 – Jum 8 Jan | Final dan kirim | Verifikasi, code freeze, pengumpulan; cadangan |

### Detail per fase

**Fase 0: Persiapan**
- Tujuan: semua anggota dapat bekerja paralel tanpa hambatan.
- Keluaran: repositori publik, struktur folder, `AGENTS.md`, pipeline CI, kerangka server dan klien berjalan lokal dan di cloud, `docs/` terisi dokumen awal.
- Kriteria selesai: tautan kerangka dapat dibuka publik; seluruh anggota dapat clone, mengisi `.env`, dan menjalankan `npm run dev`.

**Fase 1: Fondasi dan inti**
- Tujuan: mekanisme variabilitas terbukti dan kebutuhan Inti berjalan.
- Keluaran: loader dan validator konfigurasi, registry modul, auth dan RBAC, stok, permintaan, laporan, layar dasar.
- Kriteria selesai: konfigurasi tidak valid menghentikan aplikasi dengan pesan jelas; alur "catat stok → ajukan permintaan → penuhi" berjalan.

**Fase 2: Fitur variabel utama**
- Tujuan: tiga fitur variabel pertama berjalan dan P1 dirilis.
- Keluaran: Jenis Komponen (OR), Alokasi Manual/FEFO (XOR), Pemantauan Suhu, Peringatan Kedaluwarsa.
- Kriteria selesai: P1 live di cloud; mengganti konfigurasi mengubah menu dan endpoint tanpa mengubah kode.

**Fase 3: Alur donor sampai fraksionasi**
- Tujuan: melengkapi domain Tugas 1 yang paling khas.
- Keluaran: Manajemen Donor, Pengujian Lab, Fraksionasi; komponen hasil fraksionasi masuk stok.
- Kriteria selesai: P2 live dengan perbedaan fitur jelas dibanding P1.

**Fase 4: Tambahan, pengujian, dokumen**
- Tujuan: menutup syarat dokumen sambil menambah fitur sesuai sisa waktu.
- Keluaran: Excursion, Pengiriman, CSV (opsional); P3 (opsional); SRS PDF; arsitektur final; dokumentasi API; dokumentasi AI; tes lintas konfigurasi.
- Kriteria selesai: semua dokumen ada di `docs/`; tes Must lulus di CI.

**Fase 5: Final dan pengumpulan**
- Tujuan: tidak ada kejutan menjelang tenggat.
- Keluaran: README lengkap, About terisi, verifikasi akhir, link terkirim.
- Kriteria selesai: link repositori terkirim di Google Classroom; semua link live berfungsi.

## 4. Pembagian tugas (usulan)

Dibagi per irisan fitur agar setiap anggota menghasilkan kode, tes, dan commit sendiri.

| Anggota | NIM | Irisan fitur | Dokumen yang ditulis |
|---|---|---|---|
| Agi Abdul Gani | 10223110 | Fondasi: konfigurasi, validator, registry modul, auth/RBAC, CI/CD, deploy | Arsitektur, README, penggabungan akhir |
| Agnia Amalia | 10223112 | Stok, Jenis Komponen (OR), Alokasi (XOR), Permintaan, Laporan, frontend inti | SRS: bagian stok/permintaan/alokasi |
| Rendi Fauzi | 10223069 | Pemantauan Suhu, Excursion, Kedaluwarsa, Pengiriman | SRS: bagian cold chain; dokumentasi API |
| Abduh Zahid | 10223030 | Manajemen Donor, Pengujian Lab, Fraksionasi, Ekspor CSV | SRS: kerangka, domain, model fitur, kompilasi PDF |

Tanggung jawab bersama: mencatat prompt ke `docs/penggunaan-ai/`, meninjau PR anggota lain, dan memperbarui `TODO.md`.

> Pembagian ini usulan awal. Sesuaikan dengan kemampuan dan ketersediaan masing-masing, tetapi pertahankan prinsip bahwa **setiap anggota membuat commit kode**.

## 5. Alur kerja Git

- Cabang: `main` (stabil, memicu deploy), `dev` (integrasi), `feat/<ID>-<ringkas>` per tugas.
- Pull request ke `dev`, ditinjau minimal satu anggota lain; `dev` digabung ke `main` pada akhir tiap fase atau saat rilis produk.
- Format commit memuat ID kebutuhan:
  ```
  feat(FR-ALC-02): alokasi FEFO untuk permintaan
  fix(FR-STK-02): catat pelaku perubahan status
  test(FR-CFG-01): validator menolak C2 dilanggar
  docs(SRS): tambah bagian pemantauan suhu
  ```
- Issue dibuat per FR dengan label fitur dan prioritas; judul memuat ID kebutuhan.
- `main` tidak diubah langsung setelah Fase 2.

## 6. Alur kerja dengan OpenCode

Tujuan: memanfaatkan AI secara efektif **dan** menghasilkan bukti yang dibutuhkan dokumentasi.

1. **`AGENTS.md`** di akar repositori berisi aturan wajib: satu basis kode, fitur lewat konfigurasi, kode fitur hanya di `modules/<fitur>`, tanpa `if` fitur tersebar, ID kebutuhan di commit dan tes, validasi di server.
2. **Satu tugas per sesi.** Satu sesi OpenCode mengerjakan satu FR atau satu kelompok kecil FR; hasilnya dikomit dengan ID.
3. **Catat prompt.** Prompt penting disimpan di `docs/penggunaan-ai/prompts/NNN-<topik>.md` lengkap dengan teks prompt (bukan ringkasan), model dan versi, serta tanggal.
4. **Tinjau sebelum merge.** Pembuat PR memeriksa diff hasil AI: cocok dengan SRS, tes lulus, tidak menyalin kode per produk.
5. **Catat koreksi.** Setiap kali hasil AI diperbaiki manusia (bug, halusinasi, pelanggaran aturan modul), catat di `docs/penggunaan-ai/catatan-verifikasi.md`.
6. **Verifikasi fakta domain.** Angka suhu, masa simpan, dan sitasi dari AI harus dicek ke sumber primer sebelum masuk SRS.

Isi minimal `docs/penggunaan-ai/`: model (nama, versi), harness (OpenCode), prompt utama (teks lengkap), pembagian bagian SRS/kode hasil AI vs hasil revisi, refleksi kelebihan dan keterbatasan.

## 7. Definisi selesai (Definition of Done)

Sebuah kebutuhan dianggap selesai jika:

- [ ] Fungsinya berjalan di semua konfigurasi yang memilihnya, dan **tidak muncul** (UI dan API 404) di konfigurasi yang tidak memilihnya.
- [ ] Ada minimal satu tes otomatis dengan ID kebutuhan di namanya.
- [ ] Validasi dan aturan domain dilakukan di server.
- [ ] Lulus CI, sudah ditinjau, dan digabung lewat PR.
- [ ] Barisnya di matriks keterlacakan dan TODO diperbarui.

## 8. Rencana rilis produk

| Rilis | Target | Produk | Syarat |
|---|---|---|---|
| R0 | 23 Des | Kerangka kosong live | Jalur deploy terbukti |
| R1 | 31 Des | **P1 BDRS Dasar** live | Inti + OR + XOR + Pemantauan Suhu + Kedaluwarsa |
| R2 | 3 Jan | **P2 UTD Menengah** live | Donor + Lab + Fraksionasi |
| R3 | 6 Jan | P3 UTD Lengkap live (opsional) | Excursion + Pengiriman + CSV |
| Final | 7 Jan | Semua link terverifikasi | Verifikasi akhir lulus |

## 9. Pengelolaan risiko

| Risiko | Kemungkinan | Dampak | Respons |
|---|---|---|---|
| Deploy gagal atau layanan gratis tertidur | Sedang | Tinggi | Deploy sejak Fase 0; pantau; siapkan layanan cadangan |
| Fase 3 molor | Sedang | Sedang | Turunkan Lab/Fraksionasi ke Should; P2 minimal pakai Donor saja |
| Kode AI melanggar NFR-05 | Tinggi | Sedang | `AGENTS.md`, tinjauan PR, tes modul |
| Satu anggota tidak aktif | Rendah | Tinggi | Irisan fitur punya cadangan; komunikasi harian |
| Konflik merge | Sedang | Rendah | Irisan per modul; PR kecil dan sering |
| Dokumen SRS dikerjakan terlambat | Sedang | Tinggi | SRS dicicil per fase; kerangka sejak Fase 0 |
| Batas token/kuota OpenCode | Sedang | Sedang | Sesi pendek per tugas; bagi beban antar anggota |
| Nilai domain keliru | Sedang | Sedang | Nilai dibuat konfigurasi; verifikasi ke sumber resmi |

## 10. Aturan pemangkasan cakupan

Bila waktu mepet, korbankan dengan urutan: Ekspor CSV → P3 → Pengiriman → Peringatan Excursion → Fraksionasi dan Lab → FR-STK-04 → FR-EXP-02.

**Tidak boleh dikorbankan:** FR Inti, ≥ 3 fitur variabel, P1 dan P2 live, SRS PDF sesuai template, dokumentasi AI, README, riwayat commit semua anggota. Yang tidak selesai ditandai jelas di SRS dan README.

## 11. Komunikasi dan pemantauan progres

- Stand-up singkat setiap hari (teks di grup atau 10 menit daring): kemarin, hari ini, hambatan.
- Papan sederhana (GitHub Projects atau `TODO.md`) diperbarui setiap hari.
- Tinjauan akhir fase: demo singkat di akhir setiap fase dan cek gerbang fase.
- Catatan progres nyata dipindahkan ke `docs/planning/` sebagai bukti untuk penilaian.

## 12. Kriteria sukses

Proyek berhasil bila seluruh daftar pada bagian 10 di [PRD](../PRD.md) tercentang: dua atau lebih produk live dari satu basis kode, SRS dan dokumentasi lengkap di `docs/`, README memuat semua yang diminta, serta riwayat commit memperlihatkan kontribusi seluruh anggota.