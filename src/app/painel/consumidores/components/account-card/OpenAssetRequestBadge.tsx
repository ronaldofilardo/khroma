'use client';

import type { OpenAssetRequestDto } from '@/app/painel/consumidores/dto';
import { CancelRequestButton } from './cancel-request-button';

export function OpenAssetRequestBadge({ openRequest }: { readonly openRequest: OpenAssetRequestDto }) {
  return (
    <>
      <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[10px] font-semibold text-indigo-300">
        🕓 Remessa <span className="font-mono font-bold">{openRequest.requestCode}</span>
      </span>
      {openRequest.status === 'PENDENTE' && <CancelRequestButton requestId={openRequest.id} />}
    </>
  );
}
