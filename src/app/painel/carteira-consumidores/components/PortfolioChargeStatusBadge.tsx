export function PortfolioChargeStatusBadge({ status }: { readonly status: string | null }) {
  if (!status) {
    return <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--color-text-secondary)]">Sem cobrança</span>;
  }
  if (status === 'PAGA') {
    return <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-active-text)]">Em dia</span>;
  }
  if (status === 'VENCIDA') {
    return <span className="rounded bg-[var(--status-danger-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-danger-text)]">Inadimplente</span>;
  }
  return <span className="rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-pending-text)]">{status}</span>;
}
