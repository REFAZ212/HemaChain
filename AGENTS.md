# AGENTS.md - Panduan Agen HemaChain

Ringkasan operasional untuk agen. Sumber lengkap: `TECH_STANDARDS.md` di akar repo, `docs/arsitektur/ARCHITECTURE.md`, `docs/PRD.md`, `docs/planning/DEVELOPMENT_PLAN.md`, dan `docs/planning/TODO.md`.

## Wajib dibaca sebelum menulis kode

1. Baca dokumen di atas dan periksa `package.json` / `package-lock.json` untuk versi yang benar-benar terpasang.
2. Baca dokumentasi resmi untuk versi terpasang sebelum menulis konfigurasi Prisma, Tailwind CSS, Zod, React Router, dan TanStack Query. Jangan menulis dari ingatan.
3. Kerjakan satu tugas/irisan per sesi berdasarkan ID kebutuhan (mis. `FR-ALC-02`). Jangan mengerjakan fitur anggota lain.
4. Sebutkan versi aktual di `TECH_STANDARDS.md` bagian 18 (hanya mengubah tabel itu; perubahan aturan lain lewat PR `tech-standards`).

## Batas kepemilikan dan gerbang fondasi

- Fondasi (Agi): skema Prisma, migrasi, seed, `server/src/config`, `server/src/core`, modul `users`, kerangka klien, CI.
- Irisan lain menambah modul di `server/src/modules/<fitur>` dan mendaftarkannya di `server/src/modules/index.ts`, lalu menambah halaman di `client/src`.
- Jangan mengedit skema Prisma, migrasi yang sudah digabung, `server/src/config`, `server/src/core`, atau modul `users` di luar irisan fondasi. Jika membutuhkan perubahan, tulis **PERMINTAAN KE PEMILIK FONDASI** berisi: kebutuhan/ID, perubahan yang diminta, alasan, dampak ke produk P1/P2/P3, dan usulan migrasi. Tunggu persetujuan pemilik fondasi.
- Modul fitur tidak boleh mengimpor modul fitur lain secara langsung. Gunakan `ctx.events` atau layanan di `server/src/core/services`.

## Aturan arsitektur

- Satu basis kode untuk semua produk. Dilarang menyalin kode per produk.
- Fitur opsional hanya di `server/src/modules/<fitur>` dan dipasang lewat `ModuleRegistry` berdasarkan `id` modul (`FeatureId`). Modul inti memakai `id: 'core'` atau `'allocation'`.
- Jangan menulis `if (config.features.x)` di luar `server/src/config/` dan registry. Di klien, gunakan `FeatureGate` / helper di `client/src/lib/feature-gating.ts`.
- Fitur nonaktif: route tidak terpasang (API 404), menu tidak tampil, dan halaman langsung menampilkan 404.
- Nama domain di kode memakai istilah Inggris; teks UI berbahasa Indonesia. Ikuti kamus `TECH_STANDARDS.md` bagian 6.
- Logika domain tidak ditulis di controller atau komponen React. Validasi di server dengan Zod; klien hanya membantu tampilan.
- Format error API: `{ "error": "KODE", "message": "Pesan" }` lewat `AppError`. Validasi: `400 VALIDATION_ERROR`; autentikasi: `401 UNAUTHENTICATED` / `INVALID_CREDENTIALS`; otorisasi: `403 FORBIDDEN`; tidak ditemukan: `404 NOT_FOUND`; konflik: `409 CONFLICT`.
- Operasi multi-baris wajib memakai transaksi Prisma. Jangan memakai SQL mentah kecuali terpaksa.
- Jangan mengarang nilai domain (suhu, masa simpan, interval donor). Ambil dari konfigurasi/dokumen atau tandai asumsi dan tanyakan.
- Jangan menambah dependensi tanpa persetujuan. Dependensi yang sudah ada di luar daftar whitelist (`@tailwindcss/vite`, `@vitejs/plugin-react`, tooling TypeScript/ESLint/Prettier, tipe) tidak boleh ditambah lagi tanpa persetujuan. Jangan upgrade versi mayor.

## Kontrak bersama (siap dipakai lebih awal)

Semua tipe ada di path berikut; impor dengan ekstensi `.js` seperti konvensi server.

- `FeatureModule` dan `ModuleId` - `server/src/core/registry.ts`
  - `id: FeatureId | 'core' | 'allocation'`
  - `register(router: Router, ctx: AppContext): void`
  - `seed?(ctx: AppContext): Promise<void>`
- `AppContext` dan `AuthGuards` - `server/src/core/context.ts`
  - `prisma`, `events`, `clock`, `rules`, `allowedRoles`, `logger`, `auth`
  - `ctx.auth.requireAuth`, `ctx.auth.requireRole(...roles)`
- Event bus dan payload - `server/src/core/events.ts`
  - `component.created`: `{ componentId: number; componentType: 'PRBC' | 'TC' | 'FFP'; bagId: number | null; occurredAt: string }`
  - `temperature.excursion`: `{ temperatureLogId: number; equipmentId: number; occurredAt: string }`
  - `request.allocate`: `{ requestId: number; requestLineId: number; actorUserId: number; occurredAt: string }`
  - `bag.tested`: `{ bagId: number; eligibility: BagEligibility; bloodGroup: BloodGroup; rhesus: Rhesus; occurredAt: string }`
  - Pakai `ctx.events.on(nama, handler)` dan `await ctx.events.emit(nama, payload)`. Handler dijalankan berurutan.
- Pembuatan komponen darah - `server/src/core/services/blood-component.service.ts`
  - `createBloodComponent(ctx, input)` dengan `input: CreateBloodComponentInput`
  - Membuat `BloodComponent` berstatus `AVAILABLE`, menulis `ComponentStatusLog`, lalu mengemit `component.created` setelah transaksi sukses.
  - `code`, `volume`, `productionDate`, `expiresAt`, dan `source` wajib ditentukan pemanggil.
- Konfigurasi runtime - `server/src/config/`
  - `ProductConfig`, `FeatureId`, `ProductRules`, `COMPONENT_TYPES`, `ALLOCATION_STRATEGIES`, `FEATURE_IDS` di `product-config.schema.ts`
  - `ProductRuntime` (`config`, `rules`, `allowedRoles`, `activeOptionalFeatures`) di `product-runtime.ts`
  - `loadProductConfig` / `parseProductConfig` di `product-config.loader.ts`
- Error, clock, logger - `server/src/core/errors.ts`, `clock.ts`, `logger.ts`
- Modul contoh yang sudah terpasang: `server/src/modules/users/` dan `server/src/core/http/config.module.ts`.

## Konfigurasi produk

- File di `configs/products/`: P1 `p1-bdrs-dasar.json`, P2 `p2-utd-menengah.json`, P3 `p3-utd-lengkap.json`.
- Urutan validasi: schema Zod strict -> OR `componentTypes` tidak kosong/duplikat -> XOR `allocation` -> C1-C5 -> unknown field ditolak.
- Batasan: C1 `labTesting => donorManagement`; C2 `fractionation => labTesting`; C3 `excursionAlert => temperatureMonitoring`; C4 `delivery => temperatureMonitoring`; C5 `'TC' in componentTypes => temperatureMonitoring`.
- `rules` hanya memuat `expiryWarningDays` dan `minDonationIntervalDays` (sementara 7/60, perlu verifikasi domain).
- Jangan menambah cek fitur di route/modul; gunakan `id` modul dan `ctx.rules` / `ctx.allowedRoles`.

## Frontend

- React fungsional + hooks; data server lewat TanStack Query; semua panggilan API melewati `client/src/api/`.
- Formulir memakai React Hook Form + validasi Zod manual (tanpa `@hookform/resolvers` karena tidak ada di whitelist).
- Gating: `FeatureGate`, `useConfig`, `isFeatureActive`, `buildNavigation`; halaman fitur nonaktif harus menampilkan 404.
- UI berbahasa Indonesia, format Rupiah/tanggal konsisten bila relevan, tanpa gulir horizontal pada 360px dan 1280px.

## Pengujian dan verifikasi

- Nama tes memuat ID kebutuhan, mis. `it('FR-CFG-01 ...')`.
- Tes unit konfigurasi/registry/auth password-token berjalan tanpa DB. Tes integrasi DB di `server/src/modules/users/users.test.ts` hanya berjalan bila `RUN_DB_TESTS=true` dan `DATABASE_URL` tersedia.
- Tes berbasis DB memakai `hemachain_test`, bukan `hemachain_dev`.
- Sebelum menyatakan selesai, jalankan: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`. Jika lingkungan tidak memungkinkan (mis. PostgreSQL tidak tersedia), laporkan yang belum teruji dan alasannya.
- Jangan mengabaikan CI merah. Jangan menjalankan perintah destruktif (hapus DB, `git push --force`, hapus folder) tanpa konfirmasi manusia. Jangan menyentuh `.env` atau mengomit rahasia.

## Git dan penutup

- Commit hanya atas permintaan manusia. Format pesan: `tipe(ID): ringkasan`, contoh `feat(FR-ALC-02): alokasi FEFO untuk permintaan`.
- Setelah selesai, laporkan: apa yang diubah, berkas yang disentuh, hasil verifikasi, hal yang belum teruji, dan asumsi yang perlu dikonfirmasi.
