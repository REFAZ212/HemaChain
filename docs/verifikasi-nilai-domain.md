# Verifikasi Nilai Domain (Awal)

Dokumen ini mencatat verifikasi awal nilai domain yang dipakai HemaChain. Tujuannya untuk memenuhi kebutuhan dokumentasi Tugas 2 (nilai domain tidak dikarang) dan menandai mana yang sudah didukung sumber, mana yang masih asumsi.

> Status: **verifikasi awal berbasis sumber terbuka** (1 Jan 2027). Belum menggantikan verifikasi akhir oleh tim terhadap pedoman resmi terbaru yang berlaku di fasilitas/instansi.

## 1. Ringkasan hasil

| Parameter | Nilai di HemaChain (saat ini) | Temuan sumber | Status | Tindak lanjut |
|---|---|---|---|---|
| Suhu PRBC | 2-6 C (`server/src/modules/temperature/temperature.constants.ts`) | PMK No. 91/2015: PRC/WB disimpan 2-6 C; transport PRC/WB 2-10 C. WHO cold chain: red cells/whole blood +2 C sampai +6 C. | **Didukung sumber** (nilai penyimpanan) | Bedakan suhu penyimpanan vs transport bila fitur pengiriman butuh aturan transport. |
| Suhu TC/Platelet | 20-24 C | PMK No. 91/2015: TC 20-24 C dengan agitasi konstan; transport 20-24 C. WHO: platelets 20-24 C dengan agitasi. | **Didukung sumber** | Pastikan definisi "agitasi" hanya dicatat sebagai batasan operasional (tidak dimodelkan IoT). |
| Suhu FFP | -25 s.d. -18 C | PMK No. 91/2015: FFP disimpan di bawah -25 C (juga memuat variasi -20 s.d -24 C = 3 bulan, -25 s.d -29 C = 6 bulan, dst; tabel lain menyebut penyimpanan < -25 C sampai 36 bulan bila divalidasi, atau -18 s.d -25 C = 3 bulan). WHO: FFP disimpan -20 C atau lebih dingin; praktik umum -25 C atau lebih dingin untuk shelf life lebih panjang. | **Perlu keputusan** | Nilai kode saat ini `-25 s.d -18` mencampur ambang bawah/atas dari beberapa kategori PMK dan kurang presisi. Sebaiknya diputuskan: pakai rentang operasional freezer FFP yang mana (mis. <= -18 C atau <= -25 C) dan sesuaikan konstanta + pesan validasi. |
| Masa simpan PRBC | 35 hari | PMK No. 91/2015: "Sebagaimana telah divalidasi - tergantung antikoagulan dan pengawet" (tidak mematok angka tetap). WHO/Council of Europe educational module: whole blood/red cells sampai 35 hari (CPDA-1) atau tergantung additive solution (bisa 42 hari). PMI Riau (artikel sekunder) menyebut PRC 35 hari. | **Asumsi terjustifikasi sebagian** | Pertahankan 35 hari sebagai default konfigurasi sementara, tapi tandai sebagai bergantung antikoagulan/pengawet/validasi. Idealnya jadi nilai konfigurasi. |
| Masa simpan TC | 5 hari | PMK No. 91/2015: masa simpan TC 5 hari (4 jam jika sistem terbuka). WHO: penyimpanan platelet umumnya sampai 5 hari (dapat berbeda sesuai validasi/kantung). | **Didukung sumber** | Tambahkan catatan sistem terbuka = 4 jam jika kasus ini masuk cakupan (saat ini tidak dimodelkan). |
| Masa simpan FFP | 365 hari | PMK No. 91/2015: tergantung suhu penyimpanan (-18 s.d -25 C: 3 bulan; -25 s.d -29 C: 6 bulan; -30 s.d -39 C: 1 tahun; -40 s.d -64 C: 2 tahun; -65 C atau lebih rendah: 7 tahun; tabel lain juga menyebut hingga 36 bulan bila < -25 C dan divalidasi). WHO: FFP dapat disimpan lama pada suhu sangat rendah (contoh -65 C atau lebih dingin sampai 7 tahun; -25 C atau lebih dingin umum). | **Asumsi tidak presisi** | Nilai 365 hari hanya cocok untuk kategori suhu tertentu (-30 s.d -39 C pada PMK). Perlu dipetakan ke kebijakan suhu penyimpanan yang dipilih produk. |
| Interval donor minimal | 60 hari (`rules.minDonationIntervalDays`) | PMK No. 91/2015 menyebut "Interval sejak penyumbangan terakhir: Merujuk pada poin C.6" (detail C.6 tidak ditangkap lengkap dalam pencarian web). Artikel Kemkes/PMI menyebut minimal 3 bulan / 12 minggu untuk donor darah utuh. 12 minggu = 84 hari; 3 bulan dapat ditafsirkan 90 hari. | **Berisiko tidak selaras** | Nilai 60 hari lebih pendek dari 12 minggu/3 bulan yang umum dikomunikasikan. Harus diverifikasi ke PMK 91/2015 poin C.6 / SOP UTD yang dipakai dosen. |
| Volume default PRBC/TC/FFP | 250/50/200 mL | Tidak diverifikasi dari sumber primer pada verifikasi ini. | **Asumsi** | Jadikan input manual/konfigurasi; jangan klaim sebagai standar nasional. |
| Istilah UTD/BDRS | UTD/BDRS dipakai di PRD/SRS/kode | PMK/PP Indonesia menggunakan istilah Unit Transfusi Darah (UTD) dan Bank Darah Rumah Sakit (BDRS). | **Didukung sumber/regulasi** | Pertahankan. |

## 2. Sumber yang diperiksa

### Sumber primer/regulasi (Indonesia)
1. **PMK No. 91 Tahun 2015 tentang Standar Pelayanan Transfusi Darah** (Kemenkes). 
   - Halaman JDIH: https://peraturan.bpk.go.id/Details/116067/permenkes-no-91-tahun-2015
   - PDF: https://jdih.kemkes.go.id/storage/documents/pdfs/2015permenkes091.pdf
   - Poin relevan yang teridentifikasi dari hasil pembacaan web: kriteria donor (interval merujuk poin C.6), suhu/penanganan komponen darah (2-6 C PRC/WB, 20-24 C TC, di bawah -25 C FFP/kriopresipitat), transportasi, masa simpan TC 5 hari (4 jam sistem terbuka), masa simpan FFP bergantung suhu.
2. **PP No. 7 Tahun 2011 tentang Pelayanan Darah** (PDF Kemenkes/JDIH). 
   - PDF: https://jdih.kemkes.go.id/storage/documents/pdfs/2011PP007.pdf
   - Poin relevan: penyimpanan darah wajib memenuhi standar/persyaratan teknis (wadah, suhu, lama penyimpanan).

### Sumber acuan internasional
3. **WHO - Manual on the management, maintenance and use of blood cold chain equipment** (2005).
   - https://iris.who.int/server/api/core/bitstreams/1d6e2201-c68f-4158-8240-f91dd1da8db6/content
   - Poin relevan: whole blood/red cells +2 s.d +6 C; FFP -20 C atau lebih dingin (dengan tabel masa simpan per suhu); platelet concentrates +20 s.d +24 C dengan agitasi, masa simpan sampai 5 hari.
4. **WHO - Educational modules on clinical use of blood**.
   - https://iris.who.int/server/api/core/bitstreams/9065bdf6-648a-422c-98b8-18e585b25d10/content
   - Poin relevan: contoh spesifikasi produk (red cells +4?2 C, masa simpan tergantung antikoagulan/additive; platelet 20-24 C sampai 5 hari; FFP -25 C atau lebih dingin).

### Sumber sekunder (konteks lokal, bukan dasar regulasi utama)
5. **PMI Riau - Pelayanan Transfusi Darah PMI** (2025).
   - https://pmiriau.org/pelayanan-transfusi-darah-pmi-memastikan-kualitas-dan-keamanan-darah-dari-pendonor-hingga-pasien/
   - Poin relevan: jarak donor darah utuh minimal 12 minggu; PRC 2-6 C, masa simpan sampai 35 hari; trombosit 20-24 C dengan agitasi, masa simpan 5 hari.
6. **Direktorat Jenderal Kesehatan Lanjutan Kemenkes - Syarat dan Manfaat Donor Darah** (2025).
   - https://keslan.kemkes.go.id/view_artikel/4115/syarat-dan-manfaat-donor-darah
   - Poin relevan: jarak donor minimal 3 bulan/12 minggu.

## 3. Dampak ke kode/produk (untuk keputusan tim)

1. **`minDonationIntervalDays = 60`** kemungkinan terlalu pendek dibanding praktik umum 12 minggu (84 hari) / 3 bulan. Ini perlu keputusan pemilik domain/fondasi.
2. **Rentang suhu FFP** di kode (`-25 s.d -18 C`) perlu dipertegas karena PMK membedakan kategori suhu dengan masa simpan berbeda.
3. **Masa simpan PRBC/FFP** sebaiknya diperlakukan sebagai default konfigurasi yang bisa diverifikasi, bukan angka universal.
4. **Istilah UTD/BDRS** sudah sesuai.

## 4. Batasan verifikasi

- Pencarian ini memakai sumber web terbuka dan kutipan PDF yang dapat diakses publik; tidak semua tabel PMK terbaca utuh dalam satu ekstraksi.
- Poin C.6 PMK 91/2015 (detail interval donor) belum dikutip langsung dari tabel aslinya; baru dikonfirmasi dari sumber sekunder Kemkes/PMI.
- Tidak ada perubahan kode/config yang dilakukan pada verifikasi ini.
