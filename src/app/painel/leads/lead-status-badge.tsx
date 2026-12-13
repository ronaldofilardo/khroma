'use client';

export function getStatusBadge(status: string) {
  switch (status) {
    case 'ASSIGNED':
      return (
        <span className="inline-flex items-center rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2 py-0.5 text-xs font-semibold text-[var(--status-info-text)]">
          Atribuído
        </span>
      );
    case 'UNROUTED':
      return (
        <span className="inline-flex items-center rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] px-2 py-0.5 text-xs font-semibold text-[var(--status-pending-text)]">
          Sem Rota
        </span>
      );
    case 'CONVERTED':
      return (
        <span className="inline-flex items-center rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-2 py-0.5 text-xs font-semibold text-[var(--status-active-text)]">
          ✓ Convertido
        </span>
      );
    case 'DISCARDED':
      return (
        <span className="inline-flex items-center rounded bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
          ✕ Descartado
        </span>
      );
    case 'DUPLICATE':
      return (
        <span className="inline-flex items-center rounded bg-[var(--surface-subtle)] border border-[var(--border-default)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
          Duplicado
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center rounded bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
          {status}
        </span>
      );
  }
}
