import Link from 'next/link';

type PortfolioPaginationProps = {
  readonly page: number;
  readonly totalPages: number;
  readonly totalCount: number;
  readonly search?: string;
  readonly integratorId?: string;
};

function buildPageHref(targetPage: number, search?: string, integratorId?: string): string {
  const params = new URLSearchParams();
  if (search) params.set('busca', search);
  if (integratorId) params.set('integrador', integratorId);
  if (targetPage > 1) params.set('pagina', String(targetPage));
  const query = params.toString();
  return query ? `/painel/integradores?${query}` : '/painel/integradores';
}

export function PortfolioPagination({
  page,
  totalPages,
  totalCount,
  search,
  integratorId,
}: PortfolioPaginationProps) {
  if (totalPages <= 1) return null;

  const hasPrev = page > 1;
  const hasNext = page < totalPages;
  const btnClass =
    'rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs transition-colors hover:bg-[var(--surface-subtle)]';
  const disabledClass =
    'rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs opacity-40 pointer-events-none';

  return (
    <nav
      aria-label="Paginação de clientes finais da carteira"
      className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]"
    >
      <span className="tabular-nums">
        Página {page} de {totalPages} ({totalCount} clientes finais)
      </span>
      <div className="flex gap-2">
        {hasPrev ? (
          <Link href={buildPageHref(page - 1, search, integratorId)} className={btnClass}>
            Anterior
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            Anterior
          </span>
        )}
        {hasNext ? (
          <Link href={buildPageHref(page + 1, search, integratorId)} className={btnClass}>
            Próxima
          </Link>
        ) : (
          <span aria-disabled="true" className={disabledClass}>
            Próxima
          </span>
        )}
      </div>
    </nav>
  );
}
