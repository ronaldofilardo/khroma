'use client';

export function SortableTableHeader<TColumn extends string>({
  label,
  column,
  activeColumn,
  direction,
  onSort,
  align = 'left',
}: {
  readonly label: string;
  readonly column: TColumn;
  readonly activeColumn: TColumn;
  readonly direction: 'asc' | 'desc';
  readonly onSort: (column: TColumn) => void;
  readonly align?: 'left' | 'right';
}) {
  const isActive = activeColumn === column;
  const ariaSort = isActive ? (direction === 'asc' ? 'ascending' : 'descending') : 'none';
  const indicator = isActive ? (direction === 'asc' ? '▲' : '▼') : '↕';

  return (
    <th scope="col" aria-sort={ariaSort} className={`py-2 font-medium ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <button
        type="button"
        onClick={() => onSort(column)}
        className={`inline-flex items-center gap-1 font-medium transition-colors hover:text-[var(--color-text-primary)] ${
          isActive ? 'text-[var(--accent-brand-text)] font-semibold' : 'text-[var(--color-text-secondary)]'
        }`}
      >
        <span>{label}</span>
        <span aria-hidden="true" className="text-[10px] leading-none">{indicator}</span>
      </button>
    </th>
  );
}
