import { useState } from 'react';
import type { ComponentStatus, RequestStatus, ShipmentStatus, Urgency } from '../../api/types.js';
import { BloodTypeBadge } from '../../components/ui/BloodTypeBadge.js';
import { Button } from '../../components/ui/Button.js';
import { Card } from '../../components/ui/Card.js';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog.js';
import { DataTable, type DataTableColumn } from '../../components/ui/DataTable.js';
import { Drawer } from '../../components/ui/Drawer.js';
import { EmptyState } from '../../components/ui/EmptyState.js';
import { FormField } from '../../components/ui/FormField.js';
import { Icon } from '../../components/ui/icons.js';
import { Input } from '../../components/ui/Input.js';
import { LogoMark } from '../../components/ui/Logo.js';
import { Modal } from '../../components/ui/Modal.js';
import { PageHeader } from '../../components/ui/PageHeader.js';
import { Select } from '../../components/ui/Select.js';
import { Skeleton, SkeletonText } from '../../components/ui/Skeleton.js';
import {
  ComponentStatusPill,
  EligibilityPill,
  ExpiryPill,
  RequestStatusPill,
  ShipmentStatusPill,
  TemperatureStatusPill,
  UrgencyPill,
} from '../../components/ui/StatusPill.js';
import { Tabs } from '../../components/ui/Tabs.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { useToast } from '../../components/ui/Toast.js';

const componentStatuses: ComponentStatus[] = [
  'AVAILABLE',
  'QUARANTINED',
  'ALLOCATED',
  'DISTRIBUTED',
  'EXPIRED',
  'DISCARDED',
];
const requestStatuses: RequestStatus[] = [
  'NEW',
  'PARTIALLY_FULFILLED',
  'FULFILLED',
  'CANCELLED',
];
const urgencies: Urgency[] = ['ROUTINE', 'URGENT', 'EMERGENCY'];
const shipmentStatuses: ShipmentStatus[] = [
  'PREPARING',
  'IN_TRANSIT',
  'RECEIVED',
  'CANCELLED',
];

interface SampleRow {
  code: string;
  type: string;
  status: ComponentStatus;
  expiryDays: number;
}

const sampleRows: SampleRow[] = [
  { code: 'PRBC-0001', type: 'PRBC', status: 'AVAILABLE', expiryDays: 12 },
  { code: 'FFP-0002', type: 'FFP', status: 'QUARANTINED', expiryDays: 3 },
  { code: 'PRBC-0003', type: 'PRBC', status: 'EXPIRED', expiryDays: -1 },
];

export function ComponentsPage() {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const columns: DataTableColumn<SampleRow>[] = [
    {
      key: 'code',
      header: 'Kode',
      render: (row) => <span className="font-mono text-xs font-semibold">{row.code}</span>,
    },
    {
      key: 'type',
      header: 'Jenis',
      mobileHidden: true,
      render: (row) => row.type,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <ComponentStatusPill status={row.status} />,
    },
    {
      key: 'expiry',
      header: 'Masa simpan',
      render: (row) => <ExpiryPill daysUntilExpiry={row.expiryDays} warningDays={7} />,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <PageHeader
        eyebrow="Pengembangan"
        title="Galeri Komponen UI"
        description="Halaman ini hanya tersedia pada mode pengembangan untuk memeriksa token, komponen dasar, dan pemetaan status."
        actions={
          <Button leftIcon={<Icon name="refresh" />} variant="secondary" onClick={() => toast.info('Halaman galeri', 'Semua komponen ditampilkan.')}>
            Info
          </Button>
        }
      />

      <Card header={<h2 className="text-base font-semibold">Merek dan logo</h2>}>
        <div className="flex flex-wrap items-center gap-5">
          <LogoMark size={56} label="Logo HemaChain" />
          <div>
            <p className="text-lg font-bold tracking-tight text-ink">HemaChain</p>
            <p className="text-sm text-ink-muted">Manajemen rantai darah terpadu</p>
          </div>
          <div className="flex items-center gap-2">
            {(
              [
                ['brand-500', 'bg-brand-500'],
                ['brand-600', 'bg-brand-600'],
                ['sidebar', 'bg-sidebar'],
                ['canvas', 'bg-canvas'],
                ['surface', 'bg-surface'],
              ] as const
            ).map(([label, className]) => (
              <span key={label} className="flex flex-col items-center gap-1 text-[10px] text-ink-muted">
                <span className={`h-8 w-8 rounded-lg border border-border ${className}`} />
                {label}
              </span>
            ))}
          </div>
        </div>
      </Card>

      <Card header={<h2 className="text-base font-semibold">Tombol</h2>}>
        <div className="flex flex-wrap items-center gap-2">
          <Button>Simpan</Button>
          <Button variant="secondary">Batal</Button>
          <Button variant="ghost">Lewati</Button>
          <Button variant="danger">Buang Komponen</Button>
          <Button variant="danger-outline">Batalkan Permintaan</Button>
          <Button loading>Menyimpan...</Button>
          <Button size="sm" variant="secondary">Kecil</Button>
          <Button size="lg" leftIcon={<Icon name="plus" />}>Tambah Data</Button>
          <Button disabled>Nonaktif</Button>
        </div>
      </Card>

      <Card header={<h2 className="text-base font-semibold">Formulir</h2>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nama lengkap" placeholder="Contoh: Siti Aminah" required />
          <Input
            label="Cari kode"
            placeholder="PRBC-0001"
            leadingIcon={<Icon name="search" />}
            hint="Masukkan kode komponen."
          />
          <Input
            label="Email"
            type="email"
            defaultValue="bukan-email"
            error="Format email tidak valid"
            required
          />
          <Select label="Golongan darah" defaultValue="O" required>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="AB">AB</option>
            <option value="O">O</option>
          </Select>
          <Textarea
            label="Catatan"
            optional
            className="sm:col-span-2"
            placeholder="Tambahkan catatan bila perlu"
          />
          <FormField
            label="Kontrol kustom"
            htmlFor="dev-custom"
            hint="Dipakai untuk kontrol yang tidak memakai Input atau Select."
            className="sm:col-span-2"
          >
            <input
              id="dev-custom"
              type="range"
              min={0}
              max={10}
              defaultValue={5}
              className="w-full accent-brand-700"
            />
          </FormField>
        </div>
      </Card>

      <Card header={<h2 className="text-base font-semibold">Status dan lencana</h2>}>
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              ComponentStatus
            </p>
            <div className="flex flex-wrap gap-2">
              {componentStatuses.map((status) => (
                <ComponentStatusPill key={status} status={status} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              RequestStatus
            </p>
            <div className="flex flex-wrap gap-2">
              {requestStatuses.map((status) => (
                <RequestStatusPill key={status} status={status} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Urgency
            </p>
            <div className="flex flex-wrap gap-2">
              {urgencies.map((urgency) => (
                <UrgencyPill key={urgency} urgency={urgency} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              BagEligibility
            </p>
            <div className="flex flex-wrap gap-2">
              <EligibilityPill eligibility="PENDING" />
              <EligibilityPill eligibility="ELIGIBLE" />
              <EligibilityPill eligibility="NOT_ELIGIBLE" />
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              ShipmentStatus
            </p>
            <div className="flex flex-wrap gap-2">
              {shipmentStatuses.map((status) => (
                <ShipmentStatusPill key={status} status={status} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Suhu, kedaluwarsa, golongan darah
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <TemperatureStatusPill isExcursion={false} />
              <TemperatureStatusPill isExcursion />
              <ExpiryPill daysUntilExpiry={12} warningDays={7} />
              <ExpiryPill daysUntilExpiry={3} warningDays={7} />
              <ExpiryPill daysUntilExpiry={0} warningDays={7} />
              <ExpiryPill daysUntilExpiry={-2} warningDays={7} />
              <BloodTypeBadge bloodGroup="AB" rhesus="NEGATIVE" />
              <BloodTypeBadge bloodGroup="O" rhesus="POSITIVE" />
            </div>
          </div>
        </div>
      </Card>

      <Card header={<h2 className="text-base font-semibold">Tabel responsif</h2>}>
        <DataTable
          columns={columns}
          rows={sampleRows}
          keyOf={(row) => row.code}
          caption="Contoh daftar komponen"
          emptyText="Belum ada komponen"
        />
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Kondisi memuat
          </p>
          <DataTable
            columns={columns}
            rows={[]}
            keyOf={(row) => row.code}
            loading
          />
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card header={<h2 className="text-base font-semibold">Kondisi kosong</h2>}>
          <EmptyState
            title="Belum ada data"
            description="Data yang Anda cari akan muncul di sini setelah ditambahkan."
            action={<Button size="sm">Tambah Data</Button>}
          />
        </Card>
        <Card header={<h2 className="text-base font-semibold">Skeleton</h2>}>
          <div className="space-y-4">
            <Skeleton className="h-8 w-1/2" />
            <SkeletonText lines={4} />
          </div>
        </Card>
      </div>

      <Card header={<h2 className="text-base font-semibold">Dialog, drawer, toast</h2>}>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Buka Modal
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Buka Drawer
          </Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Buka Konfirmasi
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast.success('Data tersimpan', 'Perubahan berhasil diterapkan.')}
          >
            Toast sukses
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast.error('Gagal menyimpan', 'Periksa kembali isian Anda.')}
          >
            Toast galat
          </Button>
        </div>
      </Card>

      <Card header={<h2 className="text-base font-semibold">Tabs</h2>}>
        <Tabs
          items={[
            {
              id: 'ringkasan',
              label: 'Ringkasan',
              content: <p className="text-sm text-ink-muted">Konten tab ringkasan.</p>,
            },
            {
              id: 'riwayat',
              label: 'Riwayat',
              content: <p className="text-sm text-ink-muted">Konten tab riwayat.</p>,
            },
          ]}
        />
      </Card>

      <Card header={<h2 className="text-base font-semibold">Ikon</h2>}>
        <div className="flex flex-wrap gap-3 text-ink-muted">
          {(
            [
              'alert-triangle',
              'arrow-left',
              'arrow-right',
              'bell',
              'calendar',
              'chart',
              'check',
              'chevron-down',
              'chevron-left',
              'chevron-right',
              'clipboard',
              'clock',
              'compass',
              'dashboard',
              'download',
              'droplet',
              'eye',
              'eye-off',
              'filter',
              'flask',
              'home',
              'info',
              'layers',
              'loader',
              'lock',
              'logout',
              'menu',
              'package',
              'plus',
              'refresh',
              'search',
              'shield',
              'sidebar',
              'split',
              'thermometer',
              'trash',
              'truck',
              'users',
              'x',
            ] as const
          ).map((name) => (
            <span key={name} className="flex items-center gap-1.5 text-xs">
              <Icon name={name} size={18} />
              {name}
            </span>
          ))}
        </div>
      </Card>

      <Modal open={modalOpen} title="Contoh Modal" onClose={() => setModalOpen(false)}>
        <p className="text-sm text-ink-muted">
          Modal menangani fokus, tombol Escape, dan gulir halaman di belakangnya.
        </p>
      </Modal>

      <Drawer
        open={drawerOpen}
        title="Contoh Drawer"
        description="Digunakan untuk navigasi ponsel atau panel samping."
        onClose={() => setDrawerOpen(false)}
      >
        <p className="text-sm text-ink-muted">Isi drawer ditampilkan di sini.</p>
      </Drawer>

      <ConfirmDialog
        open={confirmOpen}
        title="Buang komponen?"
        description="Komponen yang dibuang tidak dapat dikembalikan ke stok tersedia. Tindakan ini akan dicatat pada riwayat status."
        confirmLabel="Ya, buang komponen"
        loading={confirmLoading}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmLoading(true);
          window.setTimeout(() => {
            setConfirmLoading(false);
            setConfirmOpen(false);
            toast.success('Komponen dibuang', 'Status komponen telah diperbarui.');
          }, 600);
        }}
      />
    </div>
  );
}
