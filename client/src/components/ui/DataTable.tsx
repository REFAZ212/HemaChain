import type { ReactNode } from 'react';
import { EmptyState } from './EmptyState.js';
import { Skeleton } from './Skeleton.js';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
  mobileLabel?: string;
  mobileHidden?: boolean;
  align?: 'left' | 'right' | 'center';
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  keyOf: (row: T) => string | number;
  emptyText?: string;
  loading?: boolean;
  empty?: ReactNode;
  caption?: string;
}

const alignClasses = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const;

export function DataTable<T>({
  columns,
  rows,
  keyOf,
  emptyText = 'Belum ada data',
  loading = false,
  empty,
  caption,
}: DataTableProps<T>) {
  if (!loading && rows.length === 0) {
    return empty ?? <EmptyState title={emptyText} />;
  }

  const mobileColumns = columns.filter((column) => !column.mobileHidden);

  return (
    <div className="w-full overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <table className="hidden w-full table-auto text-left text-sm md:table">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="bg-canvas text-xs uppercase tracking-wide text-ink-muted">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`px-3 py-2.5 font-semibold ${alignClasses[column.align ?? 'left']} ${column.className ?? ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {loading
            ? Array.from({ length: 5 }).map((_, rowIndex) => (
                <tr key={`skeleton-${rowIndex}`}>
                  {columns.map((column) => (
                    <td key={column.key} className="px-3 py-3">
                      <Skeleton className="h-4 w-full max-w-32" />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => (
                <tr key={keyOf(row)} className="align-top hover:bg-canvas/70">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`break-words px-3 py-3 text-ink ${alignClasses[column.align ?? 'left']} ${column.className ?? ''}`}
                    >
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>

      <div className="md:hidden">
        {loading ? (
          <div className="space-y-4 p-4" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((row) => (
              <li key={keyOf(row)} className="space-y-2 p-3">
                {mobileColumns.map((column) => (
                  <div
                    key={column.key}
                    className="flex flex-wrap items-start justify-between gap-2 text-sm"
                  >
                    <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                      {column.mobileLabel ?? column.header}
                    </span>
                    <div className="min-w-0 max-w-[66%] break-words text-right text-ink">
                      {column.render(row)}
                    </div>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
