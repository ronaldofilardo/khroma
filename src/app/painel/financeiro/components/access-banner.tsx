import type { BlockDto } from '@/app/painel/financeiro/dto';
/**
 * Estado do acesso (Sprint F): bloqueio auditado quando há cobrança do
 * consumidor além do prazo da política ou relatório não quitado na data
 * limite; quitação via webhook libera imediatamente.
 */
export function AccessBanner({ blocks }: { readonly blocks: readonly BlockDto[] }) {
  const integradorBlock = blocks.find((block) => block.scope === 'INTEGRADOR');
  const contaBlocks = blocks.filter((block) => block.scope === 'CONTA');

  if (integradorBlock !== undefined) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-lg)] border border-[var(--border-default)] border-l-2 border-l-[var(--status-danger-text)] bg-[var(--surface-card)] p-4 text-sm text-[var(--text-primary)]"
      >
        <strong className="text-[var(--status-danger-text)]">Pendência no fechamento:</strong>{' '}
        {integradorBlock.reason} Quite o relatório de fechamento em atraso para regularizar a
        situação financeira e evitar bloqueio operacional pelo SUPORTE.
      </div>
    );
  }

  if (contaBlocks.length > 0) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-lg)] border border-[var(--border-default)] border-l-2 border-l-[var(--status-pending-text)] bg-[var(--surface-card)] p-4 text-sm text-[var(--text-primary)]"
      >
        <strong className="text-[var(--status-pending-text)]">Acesso com restrição:</strong>{' '}
        {contaBlocks.length} conta(s) com cobrança em atraso além do prazo da política — equipamentos
        não liberados até a quitação.
        <ul className="mt-2 list-inside list-disc text-[var(--text-secondary)]">
          {contaBlocks.map((block) => (
            <li key={block.id}>{block.reason}</li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] border-l-2 border-l-[var(--status-active-text)] bg-[var(--surface-card)] p-4 text-sm text-[var(--text-primary)]">
      <strong className="text-[var(--status-active-text)]">Acesso liberado:</strong> nenhuma
      pendência de quitação — todos os equipamentos estão liberados para uso.
    </div>
  );
}
