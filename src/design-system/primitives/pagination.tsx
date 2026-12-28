import Link from 'next/link';
import clsx from 'clsx';

type PaginationProps = {
  readonly ariaLabel: string;
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number;
  readonly itemLabel?: string;
  readonly isLoading?: boolean;
  readonly getHref?: (targetPage: number) => string;
  readonly onChangePage?: (targetPage: number) => void;
};

const CONTROL_CLASS =
  'rounded-[var(--radius-sm)] border border-[var(--border-default)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-40';

/** Paginação canônica com suporte a SSR (`getHref`) ou estado cliente (`onChangePage`). */
export function Pagination({
  ariaLabel,
  page,
  totalPages,
  totalCount,
  itemLabel = 'registros',
  isLoading = false,
  getHref,
  onChangePage,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const canPrev = page > 1 && !isLoading;
  const canNext = page < totalPages && !isLoading;

  const renderControl = (label: string, targetPage: number, enabled: boolean) => {
    if (getHref && enabled) {
      return (
        <Link href={getHref(targetPage)} className={CONTROL_CLASS}>
          {label}
        </Link>
      );
    }
    return (
      <button
        type="button"
        disabled={!enabled}
        onClick={() => onChangePage?.(targetPage)}
        className={clsx(CONTROL_CLASS, !enabled && 'opacity-40')}
      >
        {label}
      </button>
    );
  };

  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]"
    >
      <span className="tabular-nums">
        Página {page} de {totalPages} ({totalCount} {itemLabel})
      </span>
      <div className="flex gap-2">
        {renderControl('Anterior', page - 1, canPrev)}
        {renderControl('Próxima', page + 1, canNext)}
      </div>
    </nav>
  );
}
