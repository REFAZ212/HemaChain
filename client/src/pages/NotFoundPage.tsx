import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-lg border border-slate-200 bg-white p-8 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-red-700">404</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Halaman yang Anda cari tidak tersedia pada konfigurasi produk ini.
      </p>
      <Link
        to="/"
        className="mt-4 rounded-md bg-red-700 px-3 py-2 text-sm font-medium text-white hover:bg-red-800"
      >
        Kembali ke beranda
      </Link>
    </div>
  );
}
