'use client';

import Link from 'next/link';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import {
  buildEquipmentRequestHref,
  collectUniqueOpenRequests,
  getOpenRequestDisplay,
} from './open-request-display';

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
    <div className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1.5">
        <p className="font-bold text-amber-300">
          📦 {assetCount} equipamento(s) com solicitação de remessa em aberto
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {requests.map((req) => {
            const display = getOpenRequestDisplay(req.status);
            const content = (
              <>
                <span className="font-mono font-bold">{req.requestCode}</span>
                <span>· {display.label}</span>
              </>
            );
            return canManage ? (
              <Link
                key={req.id}
                href={buildEquipmentRequestHref(req.requestCode)}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold hover:brightness-110 ${display.badgeClass}`}
              >
                {content}
              </Link>
            ) : (
              <span
                key={req.id}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${display.badgeClass}`}
              >
                {content}
              </span>
            );
          })}
        </div>
      </div>

      {canManage && (
        <Link
          href={buildEquipmentRequestHref()}
          className="shrink-0 rounded border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25"
        >
          Acompanhar em Equipamentos →
        </Link>
      )}
    </div>
  );
}
