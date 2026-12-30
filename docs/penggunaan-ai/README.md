# Dokumentasi Penggunaan AI — HemaChain (Kelompok 02)

Dokumen ini mencatat penggunaan AI pada mata kuliah **Rekayasa Perangkat Lunak Spesifik Domain** (Tugas 2 — Lini Produk Perangkat Lunak Rantai Pasok Transfusi Darah & Cold Chain Management).

## 1. Alat, Harness, dan Model
- **Tugas 1 (Domain Modeling):** Gemini (konteks `Tugas1_RPLSD_02.pdf`, sesuaikan versi/catatan aktual jika ada).
- **Tugas 2 (Implementasi & Dokumentasi SPL):** OpenCode (Desktop / CLI), model yang tersedia di harness (mis. Meta AI / Big Pickle — isi versi/ID model persis seperti yang tercatat di sesi OpenCode).

## 2. Prompt Utama (Utuh)
> Tempelkan prompt utama yang dipakai kelompok untuk audit repo, penyusunan konfigurasi SPL (`configs/products/`), penyusunan SRS, dan dokumentasi API/arsitektur tanpa dipotong.

### Contoh Prompt Audit & Variabilitas
Audit repositori HemaChain terhadap kebutuhan Tugas 2 SPL (domain transfusi darah & cold chain):
1. Periksa kesesuaian configs/products/ terhadap aturan fitur (jumlah fitur, grup OR/XOR, cross-tree constraints).
2. Identifikasi bagian docs/ yang masih kosong atau belum sinkron dengan README.md.
3. Susun daftar perubahan model domain dari Tugas 1 yang perlu dicatat di SRS.

## 3. Hasil AI vs Verifikasi & Revisi Kelompok
| Artefak / Bagian | Draf Awal dari AI | Verifikasi & Revisi Kelompok | Penanggung Jawab |
|---|---|---|---|
| `docs/penggunaan-ai/README.md` | Kerangka log AI & tabel ringkasan | Melengkapi ID model aktual, prompt utuh, dan bukti cek repo | Agi Abdul Gani |
| `configs/products/` | Struktur skema & contoh konfigurasi | Validasi aturan OR/XOR, cross-tree constraints, dan uji runtime | [Isi PIC] |
| `docs/SRS.pdf` | Ringkasan kebutuhan & perubahan domain | Hapus placeholder/petunjuk, cek konsistensi dengan kode & ekspor PDF | [Isi PIC] |
| `docs/api/` | Draf endpoint & respons feature guard | Cocokkan langsung dengan route & middleware di `server/` | [Isi PIC] |

## 4. Refleksi (Kelebihan & Keterbatasan)
- **Kelebihan:** Mempercepat pembacaan struktur proyek, pembuatan draf dokumentasi awal, dan pengecekan konsistensi antar-file.
- **Keterbatasan:** Tidak otomatis menjamin keakuratan status file di Git, validitas aturan SPL lintas-modul, atau kesesuaian domain medis/transfusi tanpa pengujian dan review manusia.
- **Catatan domain:** Seluruh data dan parameter bawaan hanya untuk keperluan perkuliahan, bukan untuk pelayanan transfusi sungguhan.