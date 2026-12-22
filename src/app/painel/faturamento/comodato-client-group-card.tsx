'use client';

import { useState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Badge } from '@/design-system/primitives/badge';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import type { ComodatoClientGroup } from '@/modules/billing/domain/comodato-grouping-rules';
import type { ScopedComodatoRowDto } from '@/modules/billing/server/comodato-admin-types';
import { ComodatoBoletosRow } from './comodato-boletos-row';
import type { SendComodatoTarget } from './send-comodato-boleto-modal';

type Props = {
  readonly integratorName: string;
  readonly group: ComodatoClientGroup<ScopedComodatoRowDto>;
  readonly onSendTarget: (target: SendComodatoTarget) => void;
  readonly onConfirmPayment: (installmentId: string) => void;
};

const formatRowSummary = (row: ScopedComodatoRowDto): string =>
  `${row.productCode} — ${row.productName} (${row.quantity}x) · Parcela ${row.activeInstallment?.installmentNumber}/${row.activeInstallment?.totalInstallments} · ${formatMoney(row.activeInstallment?.amount ?? 0)}`;

export function ComodatoClientGroupCard({ integratorName, group, onSendTarget, onConfirmPayment }: Props) {
  const eligibleRows = group.rows.filter((row) => row.activeInstallment?.canSendBoleto);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => eligibleRows.map((row) => row.activeInstallment!.id));
  const selectedRows = eligibleRows.filter((row) => selectedIds.includes(row.activeInstallment!.id));
  const selectedTotal = Math.round(selectedRows.reduce((sum, row) => sum + (row.activeInstallment?.amount ?? 0), 0) * 100) / 100;
  const allSelected = eligibleRows.length > 0 && selectedRows.length === eligibleRows.length;
  const toggleOne = (id: string) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((entry) => entry !== id) : [...prev, id]));
  const toggleAll = () => setSelectedIds(allSelected ? [] : eligibleRows.map((row) => row.activeInstallment!.id));
  const handleSendGroup = () => {
    if (selectedRows.length === 0) return;
    onSendTarget({
      installmentIds: selectedRows.map((row) => row.activeInstallment!.id),
      titleLabel: `${selectedRows.length} parcela(s) · ${group.consumerGroupLabel}`,
      summaryLines: [`${integratorName} › ${group.consumerGroupLabel}`, ...selectedRows.map(formatRowSummary)],
      totalAmount: selectedTotal,
    });
  };

  return (
    <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">{group.consumerGroupLabel}</span>
          <Badge tone="neutral" size="xs">{group.totalRows} equip.</Badge>
          {group.awaitingBoletoCount > 0 && <Badge tone="warning" size="xs">{group.awaitingBoletoCount} aguardando boleto</Badge>}
        </div>
        {eligibleRows.length > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleAll} className="text-[11px] font-medium text-[var(--text-secondary)] underline hover:text-[var(--text-primary)]">
              {allSelected ? 'Limpar seleção' : 'Selecionar todos'}
            </button>
            <Button variant="solid" size="sm" disabled={selectedRows.length === 0} onClick={handleSendGroup}>
              Enviar Boleto ({selectedRows.length} · {formatMoney(selectedTotal)})
            </Button>
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <th className="w-7 py-1.5" aria-label="Seleção" /><th className="py-1.5">Pedido</th><th className="py-1.5">Equipamento & S/N(s)</th>
              <th className="py-1.5">Parcelas</th><th className="py-1.5">Parcela Atual</th><th className="py-1.5">Etapa</th><th className="py-1.5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {group.rows.map((row) => {
              const instId = row.activeInstallment?.id ?? '';
              const canSend = Boolean(row.activeInstallment?.canSendBoleto);
              return (
                <ComodatoBoletosRow
                  key={row.id} row={row} selectable={canSend} selected={canSend && selectedIds.includes(instId)}
                  onToggleSelect={() => toggleOne(instId)} onConfirmPayment={onConfirmPayment}
                  onSendBoleto={() => {
                    if (!row.activeInstallment) return;
                    onSendTarget({
                      installmentIds: [row.activeInstallment.id],
                      titleLabel: `Parcela ${row.activeInstallment.installmentNumber}/${row.activeInstallment.totalInstallments}`,
                      summaryLines: [formatRowSummary(row)], totalAmount: row.activeInstallment.amount,
                    });
                  }}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
