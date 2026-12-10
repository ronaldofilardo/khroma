'use client';

import type { EquipmentRequestDto } from '@/app/painel/equipamentos/types';

export function resolveM4Badge(primary: EquipmentRequestDto): string {
  if (primary.comodatoChargeSummary) {
    return `Comodato ${primary.comodatoChargeSummary.status} (${primary.comodatoChargeSummary.installmentsCount}x)`;
  }
  if (!primary.requesterOrg?.isDistributor) return 'M4: Emitido no despacho';
  return primary.originRequest ? 'M4: Vinculado ao Integrador' : 'M4: Ao enviar ao Integrador';
}

export function InvoiceBadgeCell({
  invoices,
  isMissingInvoice,
}: {
  readonly invoices: readonly string[];
  readonly isMissingInvoice: boolean;
}) {
  if (invoices.length > 0) {
    return (
      <span className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-emerald-300">
        {invoices.join(', ')}
      </span>
    );
  }
  if (isMissingInvoice) {
    return (
      <span className="rounded bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-rose-300 font-semibold">
        Sem NF
      </span>
    );
  }
  return <span>—</span>;
}

export function SerialsSummaryCell({ serialNumbers }: { readonly serialNumbers: readonly string[] }) {
  if (serialNumbers.length === 0) return <span>—</span>;
  const suffix = serialNumbers.length > 2 ? ` +${serialNumbers.length - 2}` : '';
  return (
    <span className="text-[var(--color-text-primary)]">
      {serialNumbers.slice(0, 2).join(', ')}{suffix}
    </span>
  );
}

export function DestinationCell({ primary }: { readonly primary: EquipmentRequestDto }) {
  const finalIntegrator = primary.originRequest?.requesterOrg?.name;
  return (
    <td className="py-3">
      <div className="font-semibold text-[var(--color-text-primary)]">{primary.requesterOrg?.name ?? 'Integrador'}</div>
      {finalIntegrator && <div className="text-[11px] text-indigo-300">→ Integrador: {finalIntegrator}</div>}
      {primary.consumerAccount && (
        <div className="text-[11px] text-[var(--color-text-secondary)]">Cliente: {primary.consumerAccount.name}</div>
      )}
    </td>
  );
}
