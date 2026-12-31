'use client';

import { Heading } from '@/design-system/typography/heading';
import type {
  GestorIntegratorB2bSummaryDto,
  GestorIntegratorFirstLicenseDto,
} from '@/modules/billing/server/gestor-integrator-b2b-types';
import { IntegratorB2bClosingsCard } from './integrator-b2b-closings-card';
import { IntegratorB2bComodatosCard } from './integrator-b2b-comodatos-card';

function resolveStageLabel(row: GestorIntegratorFirstLicenseDto): string {
  if (row.integratorReportedPaidAtIso) return 'Pagamento informado';
  if (row.boletoSentAtIso) return 'Boleto enviado';
  if (row.status === 'VENCIDA') return 'Vencida';
  return 'Solicitação';
}

export function IntegratorB2bTab({ summary }: { readonly summary: GestorIntegratorB2bSummaryDto }) {
  return (
    <div className="flex flex-col gap-5">
      <IntegratorB2bClosingsCard closings={summary.closings} />
      <IntegratorB2bComodatosCard comodatos={summary.comodatos} withdrawals={summary.withdrawals} />

      <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
        <Heading as="h2" variant="card" className="mb-1 font-bold">
          Pipeline de 1ª Licença ({summary.firstLicenses.length})
        </Heading>
        <p className="mb-3 text-xs text-[var(--color-text-secondary)]">
          Etapa operacional de pagamento das ativações pendentes (sem valores cobrados dos clientes finais).
        </p>
        {summary.firstLicenses.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">Nenhuma 1ª licença pendente.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Cliente</th>
                  <th className="py-2 pr-3 font-semibold">Período</th>
                  <th className="py-2 pr-3 font-semibold">Split</th>
                  <th className="py-2 pr-3 font-semibold">Vencimento</th>
                  <th className="py-2 font-semibold">Etapa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {summary.firstLicenses.map((row) => (
                  <tr key={row.chargeId}>
                    <td className="py-2 pr-3 font-medium">{row.consumerName}</td>
                    <td className="py-2 pr-3 font-mono">{row.period}</td>
                    <td className="py-2 pr-3">{row.split}</td>
                    <td className="py-2 pr-3 tabular-nums">{new Date(row.dueDateIso).toLocaleDateString('pt-BR')}</td>
                    <td className="py-2 font-semibold">{resolveStageLabel(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
