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
            ? 'border border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
            : 'border border-zinc-600 bg-zinc-800 text-zinc-300'
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isLigado ? 'bg-emerald-400' : 'bg-zinc-400'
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
