'use client';

import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

export function FulfillSuporteSummary({
  target,
  remaining,
}: {
  readonly target: EquipmentRequestDto;
  readonly remaining: number;
}) {
  const isDistributor = Boolean(target.requesterOrg?.isDistributor);

  return (
    <div className="mb-4 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs flex justify-between items-center gap-2">
      <div className="space-y-1">
        <RequestCodeBadge code={target.requestCode} originCode={target.originRequest?.requestCode} />
        <p className="font-semibold text-[var(--color-text-primary)]">{target.requesterOrg?.name ?? 'Solicitante'}</p>
        <p className="text-[var(--color-text-secondary)]">{target.product.code} — {target.product.name}</p>
      </div>
      <div className="text-right">
        <span className="inline-block rounded bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-400">
          {isDistributor ? 'Gestor Distribuidor' : 'Integrador Direto'}
        </span>
        <p className="font-bold text-sm text-[var(--color-text-primary)] mt-1">Saldo: {remaining} un</p>
      </div>
    </div>
  );
}
