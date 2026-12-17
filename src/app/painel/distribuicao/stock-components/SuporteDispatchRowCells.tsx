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
      <span className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] px-2 py-0.5 text-[var(--status-active-text)]">
        {invoices.join(', ')}
      </span>
    );
  }
  if (isMissingInvoice) {
    return (
      <span className="rounded bg-[var(--status-danger-surface)] border border-[var(--status-danger-border)] px-2 py-0.5 text-[var(--status-danger-text)] font-semibold">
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
      {finalIntegrator && <div className="text-[11px] text-[var(--status-info-text)]">→ Integrador: {finalIntegrator}</div>}
      {primary.consumerAccount && (
        <div className="text-[11px] text-[var(--color-text-secondary)]">Cliente: {primary.consumerAccount.name}</div>
      )}
    </td>
  );
}
