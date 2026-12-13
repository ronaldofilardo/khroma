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
        className="rounded-[var(--radius-lg)] border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-4 text-sm text-[var(--status-danger-text)]"
      >
        <strong>Acesso bloqueado:</strong> {integradorBlock.reason} Quite o relatório de
        fechamento para liberar o uso dos equipamentos do período seguinte.
      </div>
    );
  }

  if (contaBlocks.length > 0) {
    return (
      <div
        role="alert"
        className="rounded-[var(--radius-lg)] border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-4 text-sm text-[var(--status-pending-text)]"
      >
        <strong>Acesso com restrição:</strong> {contaBlocks.length} conta(s) com cobrança em
        atraso além do prazo da política — equipamentos não liberados até a quitação.
        <ul className="mt-2 list-inside list-disc">
          {contaBlocks.map((block) => (
            <li key={block.id}>{block.reason}</li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-4 text-sm text-[var(--status-active-text)]">
      <strong>Acesso liberado:</strong> nenhuma pendência de quitação — todos os equipamentos
      estão liberados para uso.
    </div>
  );
}
