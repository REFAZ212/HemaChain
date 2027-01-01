# Prompt 004 - Verifikasi penuh lint/typecheck/test/build (Abduh, branch AZ)

- **Tanggal:** 2027-01-01
- **Model/Harness:** opencode / big-pickle
- **Pengguna:** Abduh Zahid Attholibi
- **Branch:** `AZ`

## Prompt pengguna
- "langsung saja jalankan ya"

## Konteks
- Lanjutan permintaan untuk menjalankan verifikasi wajib (`npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`) sesuai `AGENTS.md`.

## Yang dikerjakan AI
- `npm ci` (dependensi belum terpasang lengkap), `npm run db:generate` (Prisma Client belum ter-generate), `npm run db:migrate:prod` pada `hemachain_test` dan `hemachain_cektest_test`.
- Menjalankan keempat perintah verifikasi, termasuk `npm run test` dengan `RUN_DB_TESTS=true`.
- Mengulang dua tes gagal pada basis data bersih untuk memastikan deterministik.
- Mencatat hasil di `docs/penggunaan-ai/catatan-verifikasi.md`.

## Hasil ringkas
- `lint`, `typecheck`, `build`: lolos.
- `test` tanpa DB: 37 passed, 28 skipped.
- `test` dengan DB: 63 passed, 2 failed (modul `users` dan `delivery`, di luar cakupan AZ; tidak diubah).
