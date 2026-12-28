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
  const indicator = isActive ? (direction === 'asc' ? 'M5 15l7-7 7 7' : 'M19 9l-7 7-7-7') : 'M8 9l4-4 4 4m0 6l-4 4-4-4';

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
        <svg aria-hidden="true" className="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d={indicator} /></svg>
      </button>
    </th>
  );
}
