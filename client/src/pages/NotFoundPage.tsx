import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-card border border-border bg-surface p-8 text-center shadow-card">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">404</p>
      <h1 className="mt-2 text-xl font-semibold text-ink">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-sm text-ink-muted">
        Halaman yang Anda cari tidak tersedia pada konfigurasi produk ini.
      </p>
      <Link
        to="/"
        className="mt-4 rounded-lg bg-brand-500 px-3 py-2 text-sm font-bold text-white hover:bg-brand-600"
      >
        Kembali ke beranda
      </Link>
    </div>
  );
}
