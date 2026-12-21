'use client';

type Props = {
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number;
  readonly isLoading: boolean;
  readonly onChangePage: (page: number) => void;
};

export function SaudeFinanceiraPagination({
  page,
  totalPages,
  totalCount,
  isLoading,
  onChangePage,
}: Props) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
      <span className="tabular-nums">
        Página {page} de {totalPages} ({totalCount} registros)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1 || isLoading}
          onClick={() => onChangePage(page - 1)}
          className="rounded border border-[var(--border-subtle)] px-2.5 py-1 disabled:opacity-40"
        >
          Anterior
        </button>
        <button
          type="button"
          disabled={page >= totalPages || isLoading}
          onClick={() => onChangePage(page + 1)}
          className="rounded border border-[var(--border-subtle)] px-2.5 py-1 disabled:opacity-40"
        >
          Próxima
        </button>
      </div>
    </div>
  );
}
