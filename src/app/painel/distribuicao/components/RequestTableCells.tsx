'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

export function formatRequestQuantityLabel(quantity: number, fulfilledCount: number, isKit?: boolean): string {
  const unit = isKit ? (quantity === 1 ? 'kit' : 'kits') : 'un';
  return fulfilledCount > 0 ? `${Math.max(0, quantity - fulfilledCount)}/${quantity} ${unit}` : `${quantity} ${unit}`;
}

export function RequestRequesterCell({ requestRecord }: { readonly requestRecord: EquipmentRequestDto }) {
  return (
    <td className="py-3 font-semibold text-[var(--color-text-primary)]">
      {requestRecord.requesterOrg?.name ?? 'Integrador'}
      {requestRecord.isKit && requestRecord.consumerAccount && (
        <span className="block text-[11px] font-normal text-[var(--status-info-text)]">
          Cliente: <strong>{requestRecord.consumerAccount.name}</strong>
        </span>
      )}
    </td>
  );
}

export function RequestProductCell({ requestRecord }: { readonly requestRecord: EquipmentRequestDto }) {
  return (
    <td className="py-3 text-[var(--color-text-primary)]">
      {requestRecord.product.code} — {requestRecord.product.name}
      {requestRecord.isKit && (
        <span className="inline-block ml-1.5 rounded bg-[var(--status-info-surface)] text-[var(--status-info-text)] px-1.5 py-0.5 text-[10px] font-bold">
          KIT (+{requestRecord.kitCamerasCount ?? 4} Câms)
        </span>
      )}
      {requestRecord.isKit && requestRecord.kitCameraProduct && (
        <span className="block text-[11px] text-[var(--color-text-secondary)]">
          Câmera: {requestRecord.kitCameraProduct.code} — {requestRecord.kitCameraProduct.name}
        </span>
      )}
    </td>
  );
}
