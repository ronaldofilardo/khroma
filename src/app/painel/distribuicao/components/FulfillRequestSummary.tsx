'use client';

import { RequestCodeBadge } from '@/app/painel/components/RequestCodeBadge';
import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

export function FulfillRequestSummary({
  target,
  remaining,
}: {
  readonly target: EquipmentRequestDto;
  readonly remaining: number;
}) {
  return (
    <div className="mb-4 rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-3 text-xs flex justify-between items-center gap-2">
      <div className="space-y-1">
        <RequestCodeBadge code={target.requestCode} originCode={target.originRequest?.requestCode} />
        <p className="font-semibold text-[var(--color-text-primary)]">{target.requesterOrg?.name ?? 'Integrador'}</p>
        <p className="text-[var(--color-text-secondary)]">{target.product.code} — {target.product.name}</p>
      </div>
      <span className="font-bold text-sm text-[var(--color-text-primary)]">Saldo: {remaining} un</span>
    </div>
  );
}
