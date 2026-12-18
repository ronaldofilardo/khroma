'use client';

import Link from 'next/link';
import type { OpenAssetRequestDto } from '@/app/painel/consumidores/dto';
import { CancelRequestButton } from './cancel-request-button';
import { buildEquipmentRequestHref, getOpenRequestDisplay } from './open-request-display';

export function OpenAssetRequestBadge({
  openRequest,
  canManage = true,
}: {
  readonly openRequest: OpenAssetRequestDto;
  readonly canManage?: boolean;
}) {
  const display = getOpenRequestDisplay(openRequest.status);
  const label = (
    <>
      Remessa <span className="font-mono font-bold">{openRequest.requestCode}</span> · {display.label}
    </>
  );

  return (
    <>
      {canManage ? (
        <Link
          href={buildEquipmentRequestHref(openRequest.requestCode)}
          title="Abrir pedido em Equipamentos"
          className={`rounded border px-2 py-1 text-[10px] font-semibold hover:brightness-110 ${display.badgeClass}`}
        >
          {label}
        </Link>
      ) : (
        <span className={`rounded border px-2 py-1 text-[10px] font-semibold ${display.badgeClass}`}>
          {label}
        </span>
      )}
      {canManage && openRequest.status === 'PENDENTE' && <CancelRequestButton requestId={openRequest.id} />}
    </>
  );
}
