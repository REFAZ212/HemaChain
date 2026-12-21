# PRD: HemaChain, Lini Produk Rantai Pasok Darah dan Cold Chain

> Nama produk **HemaChain** bersifat sementara dan dapat diganti.

| Item | Keterangan |
|---|---|
| Mata kuliah | Rekayasa Perangkat Lunak Spesifik Domain (RPLSD) |
| Tugas | Tugas 2: Pengembangan Software (kelanjutan Tugas 1) |
| Kelompok | 02 |
| Versi / status | 0.1 / Draf |
| Tanggal | 21 Desember 2026 |
| Batas pengumpulan | 8 Januari 2027, 23.59 WIB |

**Anggota kelompok**

| No | Nama | NIM |
|---|---|---|
| 1 | Agi Abdul Gani | 10223110 |
| 2 | Agnia Amalia | 10223112 |
| 3 | Rendi Fauzi | 10223069 |
| 4 | Abduh Zahid | 10223030 |

---

## 1. Ringkasan

HemaChain adalah **software product line (SPL)** berbasis web untuk mengelola rantai pasok darah transfusi dan pemantauan cold chain. Satu basis kode menghasilkan beberapa produk dengan memilih fitur lewat **file konfigurasi produk**, tanpa menyalin kode.

Domainnya berasal dari Tugas 1: pendonor, kegiatan donor, kantong darah utuh, uji saring, fraksionasi menjadi PRBC/TC/FFP, penyimpanan bersuhu, hingga permintaan dan distribusi ke rumah sakit.

## 2. Latar belakang dan masalah

Pengelolaan darah menuntut ketelusuran dan kepatuhan suhu yang ketat. Setiap komponen punya masa simpan dan rentang suhu berbeda (PRBC 2–6°C, TC 20–24°C dengan agitasi, FFP beku), dan penyimpangan suhu dapat membuat komponen tidak layak transfusi. Pencatatan manual rawan salah, menyulitkan pelacakan stok, dan lambat mendeteksi komponen yang mendekati kedaluwarsa atau terpapar suhu menyimpang.

Fasilitas yang berbeda punya kebutuhan berbeda. Unit Transfusi Darah (UTD) mengelola donor, uji, dan fraksionasi, sedangkan Bank Darah Rumah Sakit (BDRS) hanya menyimpan dan menyalurkan stok. Karena itu pendekatan lini produk cocok.

## 3. Tujuan dan bukan-tujuan

**Tujuan**

1. Menyediakan satu basis kode yang dapat dikonfigurasi menjadi minimal tiga produk, dan minimal dua di antaranya live di cloud.
2. Mengimplementasikan seluruh kebutuhan Inti dan minimal tiga fitur variabel secara berjalan.
3. Menjaga ketertelusuran kebutuhan (ID FR/NFR) sampai ke kode, tes, dan commit.
4. Mendokumentasikan proses penggunaan AI (OpenCode) secara jujur dan terverifikasi.

**Bukan-tujuan**

- Integrasi dengan SIMRS, SIMDONOR, atau sistem nasional.
- Sensor suhu IoT sungguhan (log suhu dimasukkan manual atau lewat API).
- Pencatatan pasien penerima transfusi dan reaksi transfusi.
- Penerapan regulasi secara legal-formal (aturan dibuat dapat dikonfigurasi).
- Banyak cabang dalam satu instalasi (satu instalasi melayani satu fasilitas).

## 4. Pengguna dan peran

| Peran | Tanggung jawab | Tersedia di |
|---|---|---|
| ADMIN | Mengelola akun, peran, pengaturan fasilitas, daftar RS dan peralatan | Semua produk |
| PETUGAS_STOK | Mencatat stok, memenuhi permintaan, mengalokasikan komponen, mengelola pengiriman | Semua produk |
| STAF_RS | Mengajukan dan memantau permintaan komponen darah | Semua produk |
| PETUGAS_DONOR | Mengelola pendonor dan kegiatan donor | Produk dengan Manajemen Donor |
| PETUGAS_LAB | Mencatat hasil uji saring dan melakukan fraksionasi | Produk dengan Pengujian Laboratorium |

Satu akun boleh memegang beberapa peran.

## 5. Lini produk dan model variabilitas

### 5.1 Model fitur (20 fitur)

`[M]` = wajib, `[O]` = opsional.

```
HemaChain
├── [M] Pengguna dan Akses
├── [M] Stok Komponen Darah
├── [M] Permintaan Rumah Sakit
├── [M] Laporan Stok
├── [M] Jenis Komponen            (grup OR: pilih >= 1)
│   ├── PRBC
│   ├── TC
│   └── FFP
├── [M] Alokasi Komponen          (grup XOR: pilih tepat 1)
│   ├── Alokasi Manual
│   └── Alokasi FEFO
├── [O] Manajemen Donor
├── [O] Pengujian Laboratorium
├── [O] Fraksionasi Komponen
├── [O] Pemantauan Suhu
├── [O] Peringatan Temperature Excursion
├── [O] Pengiriman ke RS
├── [O] Peringatan Kedaluwarsa
└── [O] Ekspor CSV
```

Grup: **OR** (Jenis Komponen) dan **XOR** (Alokasi Komponen), memenuhi syarat minimal satu grup OR/XOR.

### 5.2 Batasan lintas-pohon

| ID | Aturan | Formula | Alasan domain |
|---|---|---|---|
| C1 | Pengujian Lab membutuhkan Manajemen Donor | `LabTesting → DonorManagement` | Uji saring dilakukan pada kantong dari kegiatan donor |
| C2 | Fraksionasi membutuhkan Pengujian Lab | `Fractionation → LabTesting` | Hanya kantong yang lolos uji yang boleh difraksionasi |
| C3 | Peringatan Excursion membutuhkan Pemantauan Suhu | `ExcursionAlert → TemperatureMonitoring` | Peringatan bersumber dari log suhu |
| C4 | Pengiriman membutuhkan Pemantauan Suhu | `Delivery → TemperatureMonitoring` | Cool box termasuk peralatan pendingin yang dipantau |
| C5 | TC membutuhkan Pemantauan Suhu | `TC → TemperatureMonitoring` | Trombosit wajib dijaga 20–24°C |

### 5.3 Konfigurasi produk

| Fitur | P1: BDRS Dasar | P2: UTD Menengah | P3: UTD Lengkap |
|---|:---:|:---:|:---:|
| Inti (pengguna, stok, permintaan, laporan) | ✓ | ✓ | ✓ |
| PRBC | ✓ | ✓ | ✓ |
| TC | – | – | ✓ |
| FFP | – | ✓ | ✓ |
| Alokasi Manual | ✓ | – | – |
| Alokasi FEFO | – | ✓ | ✓ |
| Manajemen Donor | – | ✓ | ✓ |
| Pengujian Laboratorium | – | ✓ | ✓ |
| Fraksionasi Komponen | – | ✓ | ✓ |
| Pemantauan Suhu | ✓ | ✓ | ✓ |
| Peringatan Excursion | – | – | ✓ |
| Pengiriman ke RS | – | – | ✓ |
| Peringatan Kedaluwarsa | – | ✓ | ✓ |
| Ekspor CSV | – | – | ✓ |

Ketiganya memenuhi C1 sampai C5.

- **P1 BDRS Dasar**: bank darah rumah sakit; stok datang dari UTD, tidak ada donor.
- **P2 UTD Menengah**: UTD dengan alur donor → uji → fraksionasi.
- **P3 UTD Lengkap**: semua fitur, termasuk pengiriman dan peringatan excursion.

**Target deployment:** P1 dan P2 wajib live. P3 adalah target tambahan.

## 6. Kebutuhan fungsional

Format ID: `FR-<AREA>-<nomor>`. Prioritas MoSCoW: M (Must), S (Should), C (Could). Rincian lengkap ada di `docs/SRS.pdf`.

### 6.1 Inti

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-USR-01 | Pengguna login dengan email dan kata sandi | Inti | M |
| FR-USR-02 | ADMIN membuat, menonaktifkan, dan mengubah akun serta peran | Inti | M |
| FR-USR-03 | Setiap layar dan endpoint hanya dapat diakses peran yang berhak | Inti | M |
| FR-CFG-01 | Sistem memvalidasi file konfigurasi terhadap model fitur saat dinyalakan dan menolak berjalan jika ada batasan dilanggar | Inti | M |
| FR-CFG-02 | Layar dan endpoint fitur yang tidak dipilih disembunyikan; endpoint menjawab 404 | Inti | M |
| FR-CFG-03 | Endpoint `GET /api/config` memberi tahu frontend fitur yang aktif | Inti | M |
| FR-STK-01 | Petugas mencatat komponen darah masuk: jenis, golongan, rhesus, volume, tanggal produksi, tanggal kedaluwarsa, sumber | Inti | M |
| FR-STK-02 | Komponen memiliki status: TERSEDIA, DIKARANTINA, DIALOKASIKAN, TERDISTRIBUSI, KEDALUWARSA, DIBUANG; setiap perubahan mencatat siapa dan kapan | Inti | M |
| FR-STK-03 | Petugas melihat dan memfilter stok menurut jenis, golongan, rhesus, dan status | Inti | M |
| FR-STK-04 | Petugas membuang komponen dengan alasan (kedaluwarsa, rusak, excursion, lainnya) | Inti | S |
| FR-REQ-01 | STAF_RS membuat permintaan: jenis komponen, golongan, rhesus, jumlah, urgensi | Inti | M |
| FR-REQ-02 | PETUGAS_STOK memenuhi permintaan dengan mengalokasikan komponen yang cocok jenis, golongan, dan rhesus | Inti | M |
| FR-REQ-03 | Permintaan berstatus BARU, DIPENUHI SEBAGIAN, DIPENUHI, atau DIBATALKAN | Inti | M |
| FR-RPT-01 | Laporan stok ringkas per jenis, golongan, dan status | Inti | M |

### 6.2 Fitur variabel

| ID | Kebutuhan | Fitur | Prioritas |
|---|---|---|---|
| FR-CMP-01 | Hanya jenis komponen yang dipilih dalam konfigurasi yang dapat dicatat dan diminta | Jenis Komponen (OR) | M |
| FR-ALC-01 | Alokasi manual: petugas memilih sendiri komponen untuk sebuah permintaan | Alokasi Manual | M |
| FR-ALC-02 | Alokasi FEFO: sistem mengalokasikan komponen yang kedaluwarsa paling awal | Alokasi FEFO | M |
| FR-TMP-01 | ADMIN mengelola peralatan pendingin (jenis, rentang suhu operasi, lokasi) | Pemantauan Suhu | M |
| FR-TMP-02 | Petugas mencatat log suhu berkala per peralatan; sistem menandai penyimpangan | Pemantauan Suhu | M |
| FR-TMP-03 | Komponen ditempatkan pada peralatan; sistem menolak penempatan yang rentang suhunya tidak sesuai jenis komponen | Pemantauan Suhu | S |
| FR-EXC-01 | Saat log menyimpang, komponen di peralatan itu otomatis DIKARANTINA dan petugas diberi peringatan | Peringatan Excursion | S |
| FR-EXP-01 | Menampilkan daftar komponen yang akan kedaluwarsa dalam N hari (N dapat dikonfigurasi) | Peringatan Kedaluwarsa | M |
| FR-EXP-02 | Komponen yang melewati kedaluwarsa otomatis berstatus KEDALUWARSA | Peringatan Kedaluwarsa | S |
| FR-DON-01 | PETUGAS_DONOR mengelola data pendonor | Manajemen Donor | M |
| FR-DON-02 | Mencatat kegiatan donor (skrining Hb, tekanan darah, volume) dan menolak pendonor yang belum melewati interval minimal | Manajemen Donor | M |
| FR-DON-03 | Setiap kegiatan donor yang berhasil menghasilkan satu kantong darah utuh | Manajemen Donor | M |
| FR-LAB-01 | PETUGAS_LAB mencatat hasil uji saring dan golongan darah konfirmasi per kantong | Pengujian Lab | M |
| FR-LAB-02 | Kantong berstatus LAYAK atau TIDAK LAYAK berdasarkan hasil uji | Pengujian Lab | M |
| FR-FRK-01 | Kantong LAYAK difraksionasi menjadi komponen sesuai jenis aktif; masa simpan dihitung otomatis | Fraksionasi | M |
| FR-DST-01 | Membuat pengiriman: komponen, tujuan RS, cool box, waktu berangkat | Pengiriman ke RS | S |
| FR-DST-02 | Mencatat suhu cool box saat berangkat dan tiba, serta konfirmasi penerimaan RS | Pengiriman ke RS | S |
| FR-CSV-01 | Mengekspor data stok dan permintaan dalam rentang tanggal ke CSV | Ekspor CSV | C |

## 7. Kebutuhan non-fungsional

| ID | Kategori | Kebutuhan | Verifikasi |
|---|---|---|---|
| NFR-01 | Kinerja | Layar utama dan penyimpanan data < 1 detik (p95) dengan data contoh 500 komponen | Uji beban sederhana |
| NFR-02 | Kegunaan | Semua layar berfungsi di lebar 360 px dan 1280 px tanpa gulir ke samping | Cek responsif |
| NFR-03 | Keamanan | Kata sandi di-hash (bcrypt/argon2), sesi berakhir 12 jam, akses lewat HTTPS | Tinjauan kode |
| NFR-04 | Integritas | Validasi dan perhitungan penting dilakukan di server; alokasi komponen memakai transaksi | Uji unit/API |
| NFR-05 | Pemeliharaan | Kode fitur opsional berada di modulnya sendiri dan diaktifkan lewat konfigurasi, bukan `if` tersebar | Tinjauan kode |
| NFR-06 | Pengujian | Setiap kebutuhan Must punya minimal satu tes otomatis; cakupan logika inti ≥ 60% | Laporan CI |
| NFR-07 | Deployment | Satu basis kode; produk diganti lewat file konfigurasi; berjalan lokal dengan `npm install` lalu `npm run dev` (tanpa Docker), dan ter-deploy otomatis ke cloud | Uji deploy |
| NFR-08 | Ketertelusuran | ID kebutuhan muncul di nama tes dan pesan commit | Tinjauan repo |
| NFR-09 | Auditabilitas | Perubahan status komponen mencatat pelaku dan waktu | Uji API |

## 8. Perubahan model domain dari Tugas 1

Perubahan ini dicatat juga di SRS bagian Model domain.

| No | Perubahan | Alasan |
|---|---|---|
| 1 | `UnitDonorDarah` diganti istilahnya menjadi **Fasilitas** (UTD atau BDRS) | Mengikuti istilah terkini dan mendukung dua jenis fasilitas |
| 2 | Relasi `PeralatanPendingin – KomponenDarah` dari agregasi menjadi **asosiasi** | Komponen bukan bagian dari peralatan |
| 3 | `KomponenDarah` diberi atribut `status`, `golonganDarah`, `rhesus` | Dibutuhkan untuk alokasi dan pencocokan permintaan |
| 4 | `KomponenDarah` ditandai abstrak, subkelas lengkap dan disjoint | Kelengkapan notasi generalisasi |
| 5 | Ditambahkan entitas **Pengiriman** (dengan cool box sebagai peralatan) | Cold chain saat distribusi belum terwakili |
| 6 | Atribut turunan (`tanggalDonorTerakhir`, masa simpan) dihitung, tidak disimpan ganda | Menghindari redundansi |
| 7 | Ditambahkan entitas pendukung **Pengguna** dan **RiwayatStatus** | Kebutuhan akses dan audit |
| 8 | Visibilitas atribut dihapus dari diagram domain | Bagian dari desain kode, bukan domain |

## 9. Cakupan dan prioritas pengerjaan

- **Wajib berjalan:** semua FR Inti, Jenis Komponen (OR), Alokasi (XOR), Pemantauan Suhu, Peringatan Kedaluwarsa, Manajemen Donor. Cukup untuk memenuhi syarat minimal tiga fitur variabel, dengan P1 dan P2 live.
- **Diupayakan:** Pengujian Lab, Fraksionasi (melengkapi alur P2), lalu Peringatan Excursion.
- **Opsional:** Pengiriman, Ekspor CSV, dan P3.
- Kebutuhan yang tidak sempat dikerjakan ditandai jelas di SRS dan README.

## 10. Kriteria keberhasilan

- [ ] Satu repositori GitHub publik berisi kode, README, dan folder `docs/` lengkap.
- [ ] Minimal dua konfigurasi produk live dengan perbedaan fitur yang jelas.
- [ ] Link live ada di bagian About (Website + Description) dan README.
- [ ] Model fitur ≥ 10 fitur, ≥ 1 grup OR/XOR, ≥ 2 batasan; SRS memuat ≥ 3 konfigurasi valid.
- [ ] Seluruh FR Inti dan ≥ 3 fitur variabel berjalan.
- [ ] Ganti konfigurasi cukup dengan mengganti file konfigurasi.
- [ ] SRS PDF mengikuti template, tanpa teks `[kurung siku]` atau baris Petunjuk tersisa.
- [ ] Dokumentasi AI memuat model, harness, teks prompt utama, catatan verifikasi, dan refleksi.
- [ ] Riwayat commit menunjukkan kontribusi keempat anggota.
- [ ] Akun demo per peran tersedia di README.

## 11. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Waktu hanya ±18 hari | Fitur tidak selesai | Prioritas Must/Should/Could, P3 opsional, pangkas sesuai aturan di Development Plan |
| Agen AI menghasilkan kode tersebar `if` fitur | Melanggar NFR-05 | `AGENTS.md` dengan aturan modul, tinjauan kode tiap PR |
| Deploy cloud bermasalah mendekati batas | Syarat live tidak terpenuhi | Deploy kerangka sejak fase 0, bukan di akhir |
| Kontribusi tidak merata | Riwayat commit tidak adil | Pembagian per irisan fitur, setiap anggota commit kode |
| Sitasi/aturan domain keliru | Kualitas SRS turun | Aturan masa simpan dan suhu dibuat dapat dikonfigurasi dan diverifikasi ke sumber |
| Free tier cloud tertidur atau habis | Link tidak dapat diakses | Cek status sebelum penilaian, siapkan layanan cadangan |

## 12. Asumsi

- Satu instalasi melayani satu fasilitas, dan setiap produk memakai basis datanya sendiri.
- Data contoh (seed) digunakan untuk demo; tidak ada data pasien atau pendonor sungguhan.
- Nilai masa simpan, rentang suhu, dan interval donor adalah nilai bawaan yang dapat diubah dan harus diverifikasi ke sumber resmi.
- Pengguna mengakses lewat browser modern.

## 13. Glosarium

| Istilah | Arti |
|---|---|
| UTD | Unit Transfusi Darah (sebelumnya disebut UDD) |
| BDRS | Bank Darah Rumah Sakit |
| PRBC | Packed Red Blood Cells (sel darah merah pekat) |
| TC | Thrombocyte Concentrate (konsentrat trombosit) |
| FFP | Fresh Frozen Plasma |
| Cold chain | Rantai penyimpanan dan pengiriman bersuhu terkendali |
| Temperature excursion | Penyimpangan suhu di luar batas toleransi |
| FEFO | First Expired, First Out |
| SPL | Software Product Line |