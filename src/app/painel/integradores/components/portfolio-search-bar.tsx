import Link from 'next/link';

type PortfolioSearchBarProps = {
  readonly search?: string;
  readonly integratorId?: string;
  readonly totalCount: number;
};

export function PortfolioSearchBar({ search, integratorId, totalCount }: PortfolioSearchBarProps) {
  return (
    <form
      method="get"
      action="/painel/integradores"
      className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3"
    >
      {integratorId ? <input type="hidden" name="integrador" value={integratorId} /> : null}
      <input
        type="search"
        name="busca"
        defaultValue={search ?? ''}
        placeholder="Buscar cliente final em toda a carteira..."
        aria-label="Buscar cliente final em toda a carteira"
        className="min-w-[220px] flex-1 rounded-md border border-[var(--border-default)] bg-[var(--surface-canvas)] px-3 py-1.5 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--status-info-text)]"
      />
      <button
        type="submit"
        className="rounded-md bg-[var(--accent-brand)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:bg-[var(--accent-brand-hover)] transition-colors"
      >
        Buscar
      </button>
      {search ? (
        <Link
          href={integratorId ? `/painel/integradores?integrador=${encodeURIComponent(integratorId)}` : '/painel/integradores'}
          className="rounded-md border border-[var(--border-default)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
        >
          Limpar
        </Link>
      ) : null}
      <span className="ml-auto text-xs text-[var(--text-secondary)] tabular-nums">
        {totalCount} cliente{totalCount === 1 ? '' : 's'} na carteira
      </span>
    </form>
  );
}
