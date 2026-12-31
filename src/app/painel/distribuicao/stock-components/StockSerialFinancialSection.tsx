'use client';

import type {
  StockDetailInstallmentDto,
  StockDetailLicenseChargeDto,
} from '@/modules/equipment/server/stock-tracking-detail-types';
import { Heading } from '@/design-system/typography/heading';

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR');
const fmtMoney = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function StockSerialFinancialSection({
  comodatoInstallments,
  licenseCharges,
}: {
  readonly comodatoInstallments: readonly StockDetailInstallmentDto[];
  readonly licenseCharges: readonly StockDetailLicenseChargeDto[];
}) {
  const showLicenseAmount = licenseCharges.some((ch) => ch.totalAmount !== null);
  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <Heading as="h3" variant="eyebrow" className="text-[var(--text-secondary)]">
          Parcelas de Comodato ({comodatoInstallments.length})
        </Heading>
        {comodatoInstallments.length === 0 ? (
          <p className="text-xs text-[var(--color-text-muted)]">Nenhuma cobrança de comodato vinculada.</p>
        ) : (
          <div className="max-h-48 overflow-y-auto rounded border border-[var(--color-border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="px-2 py-1.5">Parc.</th>
                  <th className="px-2 py-1.5">Vencimento</th>
                  <th className="px-2 py-1.5">Valor</th>
                  <th className="px-2 py-1.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {comodatoInstallments.map((inst) => (
                  <tr key={inst.id}>
                    <td className="px-2 py-1.5 font-mono">{inst.installmentNumber}/{inst.totalInstallments}</td>
                    <td className="px-2 py-1.5">{fmtDate(inst.dueDateIso)}</td>
                    <td className="px-2 py-1.5">{fmtMoney(inst.amount)}</td>
                    <td className="px-2 py-1.5 font-semibold">
                      {inst.status}{inst.paidAtIso ? ` (${fmtDate(inst.paidAtIso)})` : inst.integratorReportedPaidAtIso ? ' · Informado' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <Heading as="h3" variant="eyebrow" className="text-[var(--text-secondary)]">
          Cobranças de Licença & Recorrência ({licenseCharges.length})
        </Heading>
        {licenseCharges.length === 0 ? (
          <p className="text-xs text-[var(--color-text-muted)]">Nenhuma cobrança de licença encontrada.</p>
        ) : (
          <div className="max-h-44 overflow-y-auto rounded border border-[var(--color-border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="px-2 py-1.5">Período</th>
                  <th className="px-2 py-1.5">Vencimento</th>
                  {showLicenseAmount && <th className="px-2 py-1.5">Valor</th>}
                  <th className="px-2 py-1.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {licenseCharges.map((ch) => (
                  <tr key={ch.id}>
                    <td className="px-2 py-1.5 font-mono">{ch.period}</td>
                    <td className="px-2 py-1.5">{fmtDate(ch.dueDateIso)}</td>
                    {showLicenseAmount && (
                      <td className="px-2 py-1.5">{ch.totalAmount !== null ? fmtMoney(ch.totalAmount) : '—'}</td>
                    )}
                    <td className="px-2 py-1.5 font-semibold">
                      {ch.status}{ch.paidAtIso ? ` (${fmtDate(ch.paidAtIso)})` : ch.integratorReportedPaidAtIso ? ' · Informado' : ''}
                    </td>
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
