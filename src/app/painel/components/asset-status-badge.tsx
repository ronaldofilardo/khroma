'use client';

type Props = {
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly enabledAt: string | null;
  readonly disabledAt: string | null;
};

function formatDate(iso: string | null): string {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('pt-BR');
  } catch {
    return iso;
  }
}

export function AssetStatusBadge({ status, enabledAt, disabledAt }: Props) {
  const isLigado = status === 'LIGADO';

  return (
    <div className="flex flex-col items-end gap-0.5 text-right">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
          isLigado
            ? 'border border-[var(--status-active-border)] bg-[var(--status-active-surface)] text-[var(--status-active-text)]'
            : 'border border-[var(--color-border-strong)] bg-[var(--accent-brand-subtle)] text-[var(--color-text-secondary)]'
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isLigado ? 'bg-[var(--status-active-text)]' : 'bg-[var(--color-text-muted)]'
          }`}
        />
        {isLigado ? 'Ativo (Ligado)' : 'Inativo (Desligado)'}
      </span>
      <span className="text-[11px] text-[var(--color-text-muted)]">
        {isLigado
          ? enabledAt
            ? `Ativado em ${formatDate(enabledAt)}`
            : 'Ativo'
          : disabledAt
            ? `Desativado em ${formatDate(disabledAt)}`
            : 'Inativo'}
      </span>
    </div>
  );
}
