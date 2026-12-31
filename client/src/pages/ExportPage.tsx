import { useState } from 'react';
import { errorMessage } from '../api/client.js';
import { downloadExportCsv } from '../api/reports.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';

export function ExportPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async (): Promise<void> => {
    setError(null);
    setSuccess(null);
    if (startDate && endDate && Date.parse(startDate) > Date.parse(endDate)) {
      setError('Tanggal akhir tidak boleh sebelum tanggal awal');
      return;
    }
    setIsDownloading(true);
    try {
      const { blob, filename } = await downloadExportCsv(
        startDate || undefined,
        endDate || undefined,
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setSuccess(`File ${filename} berhasil diunduh.`);
    } catch (downloadError) {
      setError(errorMessage(downloadError));
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Ekspor CSV</h1>
        <p className="text-sm text-slate-600">
          Unduh data stok komponen dan permintaan darah dalam rentang tanggal tertentu sebagai file
          CSV.
        </p>
      </div>

      <section className="max-w-2xl space-y-4 rounded-lg border border-slate-200 bg-white p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Tanggal awal (opsional)"
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
          <Input
            label="Tanggal akhir (opsional)"
            type="date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </div>
        <p className="text-xs text-slate-500">
          Rentang tanggal bersifat inklusif berdasarkan tanggal data dibuat. Kosongkan salah satu
          atau kedua tanggal untuk mengambil seluruh data yang tersedia.
        </p>
        {error ? (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        {success ? (
          <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
            {success}
          </p>
        ) : null}
        <Button onClick={() => void handleDownload()} disabled={isDownloading}>
          {isDownloading ? 'Menyiapkan CSV...' : 'Unduh CSV'}
        </Button>
      </section>
    </div>
  );
}
