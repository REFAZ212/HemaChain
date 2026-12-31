# Panduan UI HemaChain

Panduan singkat untuk komponen antarmuka di `client/src`. Semua gaya memakai Tailwind CSS 4 dan token tema di `client/src/index.css`; jangan menulis nilai warna mentah di komponen atau memasang pustaka komponen/ikon tambahan.

## Token tema

Token didefinisikan lewat `@theme` di `client/src/index.css`:

- Merek: `brand-50` sampai `brand-900` dengan `brand-500` `#df2531` (merah HemaChain). Merah hanya untuk aksen dan interaksi: item menu aktif, tombol utama, sorotan grafik, serta ikon aksen header kartu. Teks di atas merah harus putih dan tebal.
- Bahaya: `danger-*` selalu dipakai bersama ikon peringatan dan teks eksplisit, dengan latar merah muda dan teks merah gelap. Jangan membuat tombol bahaya berlatar merah solid. Aksi destruktif memakai tombol gelap/outline dan wajib melewati `ConfirmDialog`.
- Semantik status: `success-*`, `warning-*`, `danger-*`, `info-*`, `distributed-*` (slate/teal untuk status terdistribusi). Status tidak boleh hanya dibedakan lewat warna.
- Netral: `ink` `#0b0b0f`, `ink-muted`, `ink-subtle`, `canvas` `#f5f6f8`, `surface` putih, `border`, serta token sidebar gelap `sidebar`, `sidebar-raised`, `sidebar-border`, `sidebar-text`, `sidebar-muted`.
- Grafik: `chart-primary` (merah merek), `chart-secondary` (tinta gelap), `chart-tertiary`, `chart-grid`, `chart-band`.
- Skala lama `slate-*` dan `red-*` diarahkan ke palet baru agar halaman lama tetap selaras.
- Tipografi: `font-sans` (font sistem) dan `font-mono` untuk kode/kantong.
- Radius: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`, dan `rounded-card` untuk kartu.
- Bayangan: `shadow-card`, `shadow-dialog`.
- Animasi: `animate-pulse-subtle` untuk skeleton dan `animate-drawer-in` untuk drawer samping seluler.

## Logo

`LogoMark` di `client/src/components/ui/Logo.tsx` adalah logo SVG asli HemaChain: tetesan darah putih di dalam kotak merah merek. Gunakan `size` untuk ukuran dan `label` bila logo berdiri sendiri sebagai gambar bermakna; tanpa `label`, logo bersifat dekoratif.

## Komponen dasar

Semua komponen berada di `client/src/components/ui`.

```tsx
import { Button } from '../components/ui/Button.js';
import { Card } from '../components/ui/Card.js';
import { Input } from '../components/ui/Input.js';
import { PageHeader } from '../components/ui/PageHeader.js';

<PageHeader
  title="Stok Komponen Darah"
  description="Catat komponen masuk dan pantau statusnya."
  actions={<Button leftIcon={<Icon name="plus" />}>Catat Komponen</Button>}
/>;

<Card>
  <Input label="Volume (mL)" type="number" required error={errors.volume?.message} />
</Card>;
```

- `Button`: `variant` (`primary`, `secondary`, `ghost`, `danger`, `danger-outline`), `size` (`sm`, `md`, `lg`), `loading`, `fullWidth`, `leftIcon`. Varian `danger` berwarna gelap, bukan merah solid.
- `Input`, `Select`, `Textarea`: `label`, `hint`, `error`, `optional`, `required`. `Input` mendukung `leadingIcon` dan `trailingAction` (misalnya tombol tampilkan/sembunyikan kata sandi). Id dan `aria-describedby` diatur otomatis.
- `FormField`: pembungkus untuk kontrol kustom; menerima `label`, `htmlFor`, `hint`, `error`, `required`, `optional`.
- `Card`: `padding` (`none`, `sm`, `md`, `lg`), `header`, `footer`, `as` (`div`, `section`, `article`), memakai `rounded-card`.
- `DataTable`: `columns`, `rows`, `keyOf`, `loading`, `empty`, `emptyText`, `caption`. Kolom mendukung `mobileHidden`, `mobileLabel`, dan `align`. Di layar kecil tabel tampil sebagai kartu bertumpuk agar tidak ada gulir horizontal.
- `Modal` dan `Drawer`: `open`, `title`, `onClose`, `footer`, `initialFocusRef`; menangani fokus, Escape, dan gulir halaman.
- `ConfirmDialog`: `open`, `title`, `description`, `confirmLabel`, `tone`, `loading`, `onConfirm`, `onCancel`. Wajib untuk aksi berisiko seperti membuang atau mengkarantina komponen, membatalkan permintaan, menonaktifkan pendonor, dan mengeluarkan komponen dari peralatan.
- `ToastProvider` sudah dipasang di `main.tsx`; gunakan `useToast()` untuk memberi umpan balik singkat:

```tsx
const toast = useToast();
toast.success('Komponen disimpan', 'Status komponen telah diperbarui.');
```

- `EmptyState`, `Skeleton`, `SkeletonText`, `PageHeader`, `Tabs`: `Tabs` menerima `items: { id, label, content }[]` dan mendukung navigasi panah keyboard.
- `Icon`: ikon SVG internal dengan prop `name` dan `size`. Daftar nama ada di `client/src/components/ui/icons.tsx`.
- `BloodTypeBadge`: menampilkan golongan darah dan rhesus dalam dua lencana kontras tinggi.

## Kerangka aplikasi

- `AppLayout` menyusun sidebar gelap yang dapat diciutkan di desktop, drawer fokus-terkunci di seluler, bilah atas lengket, dan area konten `canvas`.
- Navigasi dikelompokkan di `client/src/lib/navigation.ts`: Utama, Inventori, Permintaan, Cold Chain, Donor dan Laboratorium, Distribusi, Laporan, serta Administrasi. Kelompok kosong disembunyikan dan menu hanya muncul bila fitur aktif serta peran diizinkan lewat `buildNavigation` di `feature-gating.ts`.
- Bilah atas menampilkan breadcrumb, judul halaman dari metadata rute, tanggal panjang zona `Asia/Jakarta`, tombol notifikasi yang hanya memakai data `excursions`/`expiring-components` bila fiturnya aktif dan boleh diakses, serta menu avatar berisi nama, email, lencana peran, tautan Tentang produk, dan Keluar.
- Sidebar menyimpan preferensi ciut di `localStorage`; jangan menambah dependensi untuk pencarian menu atau drawer.

## Pemetaan status

Semua status domain dipetakan di satu tempat, `client/src/components/ui/StatusPill.tsx`. Setiap status selalu menampilkan teks dan ikon, bukan hanya warna. Label Bahasa Indonesia berasal dari `client/src/lib/domain-labels.ts`.

| Komponen | Nilai | Nada | Label |
|---|---|---|---|
| `ComponentStatusPill` | `AVAILABLE` | sukses | TERSEDIA |
| | `QUARANTINED` | peringatan | DIKARANTINA |
| | `ALLOCATED` | informasi | DIALOKASIKAN |
| | `DISTRIBUTED` | terdistribusi | TERDISTRIBUSI |
| | `EXPIRED` | kedaluwarsa (gelap) | KEDALUWARSA |
| | `DISCARDED` | netral | DIBUANG |
| `RequestStatusPill` | `NEW` | informasi | BARU |
| | `PARTIALLY_FULFILLED` | peringatan | DIPENUHI SEBAGIAN |
| | `FULFILLED` | sukses | DIPENUHI |
| | `CANCELLED` | netral | DIBATALKAN |
| `UrgencyPill` | `ROUTINE` | netral | RUTIN |
| | `URGENT` | peringatan | MENDESAK |
| | `EMERGENCY` | bahaya + cincin | DARURAT |
| `EligibilityPill` | `PENDING` | peringatan | MENUNGGU UJI |
| | `ELIGIBLE` | sukses | LAYAK |
| | `NOT_ELIGIBLE` | bahaya | TIDAK LAYAK |
| `ShipmentStatusPill` | `PREPARING` | netral | DISIAPKAN |
| | `IN_TRANSIT` | informasi | DALAM PERJALANAN |
| | `RECEIVED` | sukses | DITERIMA |
| | `CANCELLED` | netral | DIBATALKAN |
| `TemperatureStatusPill` | normal | sukses | NORMAL |
| | penyimpangan | bahaya | PENYIMPANGAN |

`ExpiryPill` menerima `daysUntilExpiry` dan `warningDays` dari halaman; nilainya tampil sebagai `H-3`, `H-0 HARI INI`, atau `LEWAT 2 HARI`. Hari ini/lewat memakai nada bahaya, mendekati batas peringatan memakai nada peringatan. Jangan menulis ulang pemetaan warna status di halaman.

## Format tanggal dan angka

Gunakan helper di `client/src/lib/format.ts`: `formatDate` dan `formatDateTime` menampilkan waktu zona `Asia/Jakarta`, `formatLongDateJakarta` untuk tanggal panjang bilah atas; `formatVolume` dan `formatTemperature` memakai `Intl.NumberFormat('id-ID')`. Konversi nilai `datetime-local` memakai `toDateTimeLocalValue` dan `dateTimeLocalToIso` agar ditafsirkan sebagai WIB.

## Galeri komponen

Jalankan mode pengembangan (`npm run dev:p1`, `dev:p2`, atau `dev:p3`), lalu buka `/dev/komponen`. Rute ini tidak terdaftar pada build produksi. Halaman ini memakai data contoh dan tidak memanggil API.
