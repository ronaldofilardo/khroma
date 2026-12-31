'use client';

import { Heading } from '@/design-system/typography/heading';
import type {
  GestorIntegratorComodatoDto,
  GestorIntegratorWithdrawalDto,
} from '@/modules/billing/server/gestor-integrator-b2b-types';

const fmtMoney = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—');

export function IntegratorB2bComodatosCard({
  comodatos,
  withdrawals,
}: {
  readonly comodatos: readonly GestorIntegratorComodatoDto[];
  readonly withdrawals: readonly GestorIntegratorWithdrawalDto[];
}) {
  return (
    <section className="space-y-5 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <div>
        <Heading as="h2" variant="card" className="mb-3 font-bold">Comodatos ({comodatos.length})</Heading>
        {comodatos.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">Nenhum comodato ativo ou histórico.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Produto</th>
                  <th className="py-2 pr-3 font-semibold text-center">Qtd</th>
                  <th className="py-2 pr-3 font-semibold text-right">Total</th>
                  <th className="py-2 pr-3 font-semibold">Parcelas (P/V/I)</th>
                  <th className="py-2 pr-3 font-semibold">Próx. Venc.</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {comodatos.map((com) => (
                  <tr key={com.id}>
                    <td className="py-2 pr-3">{com.productLabel}</td>
                    <td className="py-2 pr-3 text-center tabular-nums">{com.quantity}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{fmtMoney(com.totalAmount)}</td>
                    <td className="py-2 pr-3 tabular-nums">{com.paidCount}/{com.overdueCount}/{com.reportedCount} de {com.totalInstallments}</td>
                    <td className="py-2 pr-3 tabular-nums">{fmtDate(com.nextDueDateIso)}</td>
                    <td className="py-2 font-semibold">{com.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <Heading as="h3" variant="card" className="mb-3 font-bold">Retiradas — Janela de 30 dias ({withdrawals.length})</Heading>
        {withdrawals.length === 0 ? (
          <p className="text-xs text-[var(--color-text-secondary)]">Nenhuma retirada de comodato registrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Série</th>
                  <th className="py-2 pr-3 font-semibold">Produto</th>
                  <th className="py-2 pr-3 font-semibold">Prazo 30d</th>
                  <th className="py-2 pr-3 font-semibold">Multa</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border-subtle)]">
                {withdrawals.map((wd) => (
                  <tr key={wd.id}>
                    <td className="py-2 pr-3 font-mono">{wd.serialNumber}</td>
                    <td className="py-2 pr-3">{wd.productName}</td>
                    <td className="py-2 pr-3 tabular-nums">
                      {fmtDate(wd.returnDeadlineIso)}
                      {wd.isOverdue && (
                        <span className="ml-2 rounded bg-[var(--status-danger-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-danger-text)]">
                          Prazo vencido
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-3 tabular-nums">{wd.penaltyAmount !== null ? fmtMoney(wd.penaltyAmount) : '—'}</td>
                    <td className="py-2 font-semibold">{wd.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
