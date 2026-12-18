'use client';

import Link from 'next/link';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import {
  buildEquipmentRequestHref,
  collectUniqueOpenRequests,
} from './open-request-display';

/** Resumo único de remessas em aberto no topo da seção (detalhes por ativo ficam nas linhas). */
export function AccountOpenRequestsBanner({
  assets,
  canManage,
}: {
  readonly assets: readonly AssetDto[];
  readonly canManage: boolean;
}) {
  const { assetCount, requests } = collectUniqueOpenRequests(assets);
  if (assetCount === 0) return null;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="font-bold text-[var(--status-pending-text)]">
        {assetCount} equipamento(s) com solicitação de remessa em aberto ({requests.length} pedido(s))
      </p>

      {canManage && (
        <Link
          href={buildEquipmentRequestHref(requests[0]?.requestCode)}
          className="shrink-0 rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-3 py-1.5 text-[11px] font-bold text-[var(--status-pending-text)] hover:bg-[var(--status-pending-surface)]"
        >
          Acompanhar em Equipamentos →
        </Link>
      )}
    </div>
  );
}
