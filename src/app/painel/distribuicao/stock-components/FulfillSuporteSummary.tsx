'use client';

import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

function resolveComodatoM4Label(target: EquipmentRequestDto): string {
  if (!target.requesterOrg?.isDistributor) {
    return 'M4: Boleto de comodato será emitido ao Integrador no despacho';
  }
  if (target.originRequest) {
    return 'M4: Boleto de comodato emitido ao Integrador de origem';
  }
  return 'M4: Sem comodato no despacho — emitido quando o Gestor enviar ao Integrador';
}

export function FulfillSuporteSummary({
  target,
  remaining,
}: {
  readonly target: EquipmentRequestDto;
  readonly remaining: number;
}) {
  const isDistributor = Boolean(target.requesterOrg?.isDistributor);
  const finalIntegrator = target.originRequest?.requesterOrg?.name;

  return (
    <div className="mb-4 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs flex flex-col gap-2">
      <div className="flex justify-between items-start gap-2">
        <div className="space-y-1">
          <RequestCodeBadge code={target.requestCode} originCode={target.originRequest?.requestCode} />
          <p className="font-semibold text-[var(--color-text-primary)]">{target.requesterOrg?.name ?? 'Solicitante'}</p>
          {finalIntegrator && (
            <p className="text-[11px] text-[var(--status-info-text)]">Destino final: Integrador {finalIntegrator}</p>
          )}
          {target.consumerAccount && (
            <p className="text-[11px] text-[var(--color-text-secondary)]">Consumidor: {target.consumerAccount.name}</p>
          )}
          <p className="text-[var(--color-text-secondary)]">{target.product.code} — {target.product.name}</p>
        </div>
        <div className="text-right">
          <span className="inline-block rounded bg-[var(--status-info-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--status-info-text)]">
            {isDistributor ? 'Gestor Distribuidor' : 'Integrador Direto'}
          </span>
          <p className="font-bold text-sm text-[var(--color-text-primary)] mt-1">Saldo: {remaining} un</p>
        </div>
      </div>
      <div className="rounded bg-[var(--status-info-surface)] border border-[var(--status-info-border)] px-2.5 py-1 text-[11px] text-[var(--status-info-text)]">
        {resolveComodatoM4Label(target)}
      </div>
    </div>
  );
}
