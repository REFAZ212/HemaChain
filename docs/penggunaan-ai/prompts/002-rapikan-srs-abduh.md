# Prompt 002 - Rapikan SRS (Abduh, branch AZ)

- **Tanggal:** 2027-01-01
- **Model/Harness:** opencode / big-pickle (sesuai sesi agent)
- **Pengguna:** Abduh Zahid Attholibi
- **Branch:** `AZ`

## Prompt pengguna (ringkas + inti)

1. "aku abduh zahid attholibi pengerjaan untuk abduh zahid atthholibi yang mana saja?"
2. "oke kerjakan saya abduh zahid attholibi kerjakan di branck AZ aja ya"

## Konteks yang diberikan ke agent
- Repo HemaChain (SPL rantai pasok darah/cold chain), dokumen `README.md`, `docs/PRD.md`, `docs/arsitektur/*`, `TECH_STANDARDS.md`, `docs/planning/*`, `AGENTS.md`, config produk, dan status git branch AZ.

## Hasil yang diminta/dikerjakan
- Identifikasi tugas Abduh berdasarkan rencana/TODO.
- Kerjakan tugas Abduh di branch AZ (fokus dokumen SRS yang menjadi tanggung jawab AZ).

## Output AI (artefak)
- Perbaikan `docs/SRS.md` (rapikan encoding/karakter rusak, tambah diagram domain ringkas, sesuaikan bagian antarmuka API agar merujuk `docs/api/README.md`).
- Regenerasi `docs/SRS.html` dan `docs/SRS.pdf`.
- Pembaruan `docs/penggunaan-ai/catatan-verifikasi.md`.
- Pembaruan checklist AZ di `docs/planning/TODO.md` untuk item SRS yang dikerjakan.

## Catatan verifikasi manusia
- Isi SRS dicek silang dengan PRD/arsitektur/standar/config/kode modul.
- PDF dihasilkan lewat Microsoft Edge headless.
- Nilai domain (suhu/masa simpan/interval donor) tetap ditandai asumsi dan belum diverifikasi ke sumber resmi.
- Template resmi Tugas 2 (`docs/referensi/`) tidak ada di repo, sehingga kesesuaian format template belum bisa dipastikan 100%.
