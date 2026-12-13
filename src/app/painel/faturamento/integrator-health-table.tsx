'use client';

import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { formatMoney } from '@/app/painel/faturamento/amount-format';
import type { GestorHierarchyNode } from '@/modules/billing/domain/faturamento-types';

interface IntegratorHealthRow {
  readonly id: string;
  readonly gestorName: string;
  readonly integratorName: string;
  readonly consumersCount: number;
  readonly billed: number;
  readonly paid: number;
  readonly overdue: number;
  readonly open: number;
}

function summarizeHierarchy(hierarchy: readonly GestorHierarchyNode[]): IntegratorHealthRow[] {
  const rows: IntegratorHealthRow[] = [];
  for (const gestor of hierarchy) {
    for (const integrator of gestor.integrators) {
      let billed = 0;
      let paid = 0;
      let overdue = 0;
      let open = 0;
      for (const consumer of integrator.consumers) {
        for (const charge of consumer.charges) {
          billed += charge.totalAmount;
          if (charge.status === 'PAGA') paid += charge.totalAmount;
          else if (charge.status === 'VENCIDA') overdue += charge.totalAmount;
          else if (charge.status === 'EMITIDA') open += charge.totalAmount;
        }
      }
      rows.push({
        id: integrator.integratorId,
        gestorName: gestor.gestorName,
        integratorName: integrator.integratorName,
        consumersCount: integrator.consumers.length,
        billed,
        paid,
        overdue,
        open,
      });
    }
  }
  return rows;
}

/** Saúde financeira agregada por integrador para acompanhamento diário do gestor e suporte. */
export function IntegratorHealthTable({ hierarchy }: { readonly hierarchy: readonly GestorHierarchyNode[] }) {
  const rows = summarizeHierarchy(hierarchy);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Saúde Financeira por Integrador
      </Heading>
      <Text tone="secondary" className="mb-3 text-xs">
        Visão gerencial diária de faturamento, quitações e inadimplência da rede.
      </Text>
      {rows.length === 0 ? (
        <Text tone="muted">Nenhum integrador no recorte atual.</Text>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border-strong)] text-left text-xs uppercase text-[var(--text-muted)]">
                <th className="py-2 pr-3">Integrador</th>
                <th className="py-2 pr-3">Gestor</th>
                <th className="py-2 pr-3">Consumidores</th>
                <th className="py-2 pr-3">Faturado</th>
                <th className="py-2 pr-3">Pago</th>
                <th className="py-2 pr-3">Em aberto</th>
                <th className="py-2 pr-3">Vencido</th>
                <th className="py-2 pr-3">Adimplência</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const rate = row.billed > 0 ? Math.round((row.paid / row.billed) * 100) : 100;
                return (
                  <tr key={row.id} className="border-b border-[var(--color-border-subtle)]">
                    <td className="py-2 pr-3 font-medium">{row.integratorName}</td>
                    <td className="py-2 pr-3 text-[var(--color-text-secondary)]">{row.gestorName}</td>
                    <td className="py-2 pr-3">{row.consumersCount}</td>
                    <td className="py-2 pr-3">{formatMoney(row.billed)}</td>
                    <td className="py-2 pr-3 text-[var(--status-active-text)]">{formatMoney(row.paid)}</td>
                    <td className="py-2 pr-3">{formatMoney(row.open)}</td>
                    <td className="py-2 pr-3 text-[var(--status-danger-text)]">{formatMoney(row.overdue)}</td>
                    <td className="py-2 pr-3 font-semibold">{rate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
