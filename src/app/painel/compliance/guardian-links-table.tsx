'use client';

import type { GuardianLinkItem } from './compliance-types';

export function GuardianLinksTable({
  guardianLinks,
}: {
  readonly guardianLinks: readonly GuardianLinkItem[];
}) {
  return (
    <div className="lg:col-span-2 overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-text-secondary)]">
          <tr>
            <th className="p-3">Menor de Idade</th>
            <th className="p-3">Responsável Legal</th>
            <th className="p-3">Vínculo</th>
            <th className="p-3">Verificação</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {guardianLinks.length === 0 ? (
            <tr>
              <td colSpan={4} className="p-6 text-center text-[var(--color-text-secondary)] text-xs">
                Nenhum vínculo de menor cadastrado.
              </td>
            </tr>
          ) : (
            guardianLinks.map((link) => (
              <tr key={link.id} className="hover:bg-[var(--color-surface-subtle)] text-xs">
                <td className="p-3 font-medium text-[var(--color-text-primary)]">
                  {link.minorFullName}
                </td>
                <td className="p-3 text-[var(--color-text-primary)]">{link.guardianFullName}</td>
                <td className="p-3 text-[var(--color-text-secondary)]">{link.relation}</td>
                <td className="p-3">
                  {link.verifiedAt ? (
                    <span className="rounded bg-[var(--status-active-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-active-text)]">
                      Verificado
                    </span>
                  ) : (
                    <span className="rounded bg-[var(--status-pending-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--status-pending-text)]">
                      Pendente
                    </span>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
