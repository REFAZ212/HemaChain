import type { Prisma } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import type { CsvExportQuery } from './csv-export.schemas.js';

const CSV_HEADER = [
  'jenis_data',
  'kode',
  'jenis_komponen',
  'golongan_darah',
  'rhesus',
  'volume_ml',
  'status',
  'rumah_sakit',
  'urgensi',
  'tanggal_produksi',
  'kedaluwarsa',
  'tanggal_dibuat',
  'keterangan',
];

export function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function toCsvRow(values: Array<string | number | null | undefined>): string {
  return values.map(csvEscape).join(',');
}

function dateFilter(query: CsvExportQuery): Prisma.DateTimeFilter | undefined {
  const filter: Prisma.DateTimeFilter = {};
  if (query.startDate) filter.gte = query.startDate;
  if (query.endDate) filter.lte = query.endDate;
  return Object.keys(filter).length > 0 ? filter : undefined;
}

export async function exportCsv(ctx: AppContext, query: CsvExportQuery) {
  const createdAt = dateFilter(query);
  const [components, requests] = await Promise.all([
    ctx.prisma.bloodComponent.findMany({
      where: {
        type: { in: ctx.componentTypes },
        ...(createdAt ? { createdAt } : {}),
      },
      orderBy: { id: 'asc' },
    }),
    ctx.prisma.bloodRequest.findMany({
      where: createdAt ? { createdAt } : {},
      include: {
        hospital: { select: { name: true, code: true } },
        lines: { orderBy: { id: 'asc' } },
      },
      orderBy: { id: 'asc' },
    }),
  ]);

  const rows = [toCsvRow(CSV_HEADER)];

  for (const component of components) {
    rows.push(
      toCsvRow([
        'STOK',
        component.code,
        component.type,
        component.bloodGroup,
        component.rhesus,
        component.volume,
        component.status,
        '',
        '',
        component.productionDate.toISOString(),
        component.expiresAt.toISOString(),
        component.createdAt.toISOString(),
        component.source,
      ]),
    );
  }

  for (const request of requests) {
    const linesSummary = request.lines
      .map(
        (line) =>
          `${line.componentType} ${line.bloodGroup} ${line.rhesus === 'POSITIVE' ? '+' : '-'} x${line.quantity} (terpenuhi ${line.fulfilledQuantity})`,
      )
      .join('; ');
    rows.push(
      toCsvRow([
        'PERMINTAAN',
        request.code,
        '',
        '',
        '',
        '',
        request.status,
        request.hospital.name,
        request.urgency,
        '',
        '',
        request.createdAt.toISOString(),
        linesSummary,
      ]),
    );
  }

  const generatedAt = ctx.clock.now();
  const filename = `hemachain-export-${generatedAt.toISOString().slice(0, 10)}.csv`;
  return {
    filename,
    csv: `${rows.join('\r\n')}\r\n`,
    rowCount: components.length + requests.length,
    generatedAt: generatedAt.toISOString(),
  };
}
