'use client';

import { Heading } from '@/design-system/typography/heading';
import type { GestorIntegratorClosingDto } from '@/modules/billing/server/gestor-integrator-b2b-types';

const fmtMoney = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—');

export function IntegratorB2bClosingsCard({ closings }: { readonly closings: readonly GestorIntegratorClosingDto[] }) {
  return (
    <section className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5">
      <Heading as="h2" variant="card" className="mb-3 font-bold">Fechamentos B2B & Complementos</Heading>
      {closings.length === 0 ? (
        <p className="text-xs text-[var(--color-text-secondary)]">Nenhum fechamento emitido para este integrador.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="py-2 pr-3 font-semibold">Período</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold text-right">Valor</th>
                <th className="py-2 pr-3 font-semibold text-right">Retido</th>
                <th className="py-2 pr-3 font-semibold">Corte / Venc.</th>
                <th className="py-2 pr-3 font-semibold">Quitação</th>
                <th className="py-2 font-semibold">Complementos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-subtle)]">
              {closings.map((rep) => (
                <tr key={rep.id}>
                  <td className="py-2 pr-3 font-mono">{rep.period} v{rep.version}</td>
                  <td className="py-2 pr-3 font-semibold">{rep.status}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{fmtMoney(rep.totalAmount)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{fmtMoney(rep.heldAmount)}</td>
                  <td className="py-2 pr-3 tabular-nums">{fmtDate(rep.cutoffDateIso ?? rep.dueDateIso)}</td>
                  <td className="py-2 pr-3 tabular-nums">{fmtDate(rep.paidAtIso)}</td>
                  <td className="py-2 text-[var(--color-text-secondary)]">
                    {rep.complements.length === 0
                      ? '—'
                      : rep.complements.map((comp) => `${fmtMoney(comp.amount)} (${comp.status})`).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
