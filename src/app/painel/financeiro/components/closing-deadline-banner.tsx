'use client';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

/**
 * Aviso destacado ao integrador sobre a data limite de contestação, aceite automático
 * e continuidade de cobranças enquanto houver licença inadimplente sem quitação.
 */
export function ClosingDeadlineBanner({
  cutoffDate,
  period,
}: {
  readonly cutoffDate: string | null;
  readonly period: string;
}) {
  return (
    <div
      role="status"
      className="rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-surface)] p-4 text-sm text-[var(--status-warning-text)]"
    >
      <p className="font-bold">
        Atenção ao fechamento {period}:
        {cutoffDate !== null
          ? ` data limite para alterações e contestações até ${formatDate(cutoffDate)}.`
          : ' confira os itens do relatório antes da emissão da cobrança mensal.'}
      </p>
      <p className="mt-1 text-xs">
        O aceite da cobrança mensal é gerado automaticamente quando não há contestação até a data
        limite. Licenças geradas e não pagas são consideradas inadimplentes até a quitação; enquanto
        não houver baixa ou quitação, o sistema continua gerando relatórios e cobranças normalmente.
      </p>
    </div>
  );
}
