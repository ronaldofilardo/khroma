'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { ChargeDto } from '@/app/painel/financeiro/dto';
import { syncAllIntegratorAsaasAction } from '@/app/painel/financeiro/integrator-asaas-charge-actions';

export function AsaasSyncBar({
  charges,
  lastSyncAt,
  canManage,
}: {
  readonly charges: readonly ChargeDto[];
  readonly lastSyncAt: string | null;
  readonly canManage: boolean;
}) {
  const [state, action, pending] = useActionState(syncAllIntegratorAsaasAction, initialFormState);
  const asaasCharges = charges.filter((entry) => entry.channel === 'INTEGRADOR_ASAAS');
  const received = asaasCharges.filter((entry) => entry.status === 'PAGA').length;
  const open = asaasCharges.filter((entry) => entry.status === 'EMITIDA').length;
  const overdue = asaasCharges.filter((entry) => entry.status === 'VENCIDA').length;

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4">
          <span>Recebido: <strong className="text-[var(--status-active-text)]">{received}</strong></span>
          <span>Pendente: <strong>{open}</strong></span>
          <span>Em atraso: <strong className="text-[var(--status-danger-text)]">{overdue}</strong></span>
        </div>
        {canManage && (
          <form action={action} className="flex items-center gap-2">
            <Button type="submit" size="sm" variant="outline" disabled={pending}>
              {pending ? 'Atualizando…' : 'Atualizar status'}
            </Button>
          </form>
        )}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span>
          Última atualização:{' '}
          <strong>{lastSyncAt ? new Date(lastSyncAt).toLocaleString('pt-BR') : 'ainda não realizada'}</strong>
        </span>
        <span>Exibe apenas parcelas geradas pelo KHROMA. Cobranças criadas direto no Asaas não aparecem aqui.</span>
      </div>
      <FormFeedback ok={state.ok} message={state.message} />
    </section>
  );
}
