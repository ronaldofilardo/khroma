'use client';

import { useState } from 'react';
import { XeqmateSignalBadge } from '@/design-system/feedback/xeqmate-signal-badge';
import type { ProcessorSignalAccountDto } from '@/modules/equipment/server/processor-signal-read';
import { ProcessorAccountItemsPanel } from './ProcessorAccountItemsPanel';

type Props = {
  readonly account: ProcessorSignalAccountDto;
  readonly isPending: boolean;
  readonly isRowBusy: boolean;
  readonly onToggle: (consumerAccountId: string, decision: 'RELEASE' | 'CUT') => void;
};

function resolveComplianceBadge(account: ProcessorSignalAccountDto): { readonly label: string; readonly className: string } {
  if (account.hasOpenBlock) {
    return { label: 'Em atraso / Bloqueado', className: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]' };
  }
  if (account.activeLicenseCount === 0) {
    return { label: 'Aguardando 1ª licença', className: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]' };
  }
  if (account.signal.readyToRelease || account.pendingNewItemsCount > 0) {
    const label = account.signal.status === 'ATIVO'
      ? `OK — ${account.pendingNewItemsCount} novo(s) item(ns)`
      : 'OK — Pode liberar o sinal';
    return { label, className: 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)]' };
  }
  return { label: 'Em dia · Sinal liberado', className: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' };
}

export function ProcessorToggleRow({ account, isPending, isRowBusy, onToggle }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isReleased = account.signal.status === 'ATIVO';
  const hasNewPendingOnActive = isReleased && account.pendingNewItemsCount > 0 && !account.hasOpenBlock;
  const canToggle = account.activeLicenseCount > 0 && (!account.hasOpenBlock || isReleased);
  const nextDecision = isReleased ? 'CUT' : 'RELEASE';
  const badge = resolveComplianceBadge(account);

  return (
    <>
      <tr className="hover:bg-[var(--color-surface-subtle)]">
        <td className="p-3 font-medium text-[var(--color-text-primary)]">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="flex items-center gap-1.5 text-left hover:underline"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={`h-3.5 w-3.5 text-[var(--color-text-secondary)] transition-transform ${expanded ? 'rotate-90' : ''}`}>
              <path d="M6 4l4 4-4 4" />
            </svg>
            <span>{account.name}</span>
          </button>
        </td>
        <td className="p-3 text-[var(--color-text-secondary)]">{account.integratorName}</td>
        <td className="p-3 text-center font-mono text-[var(--color-text-primary)]">{account.activeLicenseCount}</td>
        <td className="p-3">
          <span className={`rounded px-2 py-0.5 font-semibold ${badge.className}`}>{badge.label}</span>
        </td>
        <td className="p-3">
          <XeqmateSignalBadge status={account.signal.status} lastPulseAt={account.signal.lastPulseAt} readyToRelease={account.signal.readyToRelease} showPartnerName />
        </td>
        <td className="p-3 text-right">
          <div className="inline-flex items-center justify-end gap-2">
            {hasNewPendingOnActive && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => onToggle(account.id, 'RELEASE')}
                className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--status-pending-text)] hover:opacity-90 disabled:opacity-50"
              >
                Liberar novos
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={isReleased}
              aria-busy={isRowBusy}
              aria-label={`${isReleased ? 'Cortar' : 'Liberar'} sinal para ${account.name}`}
              disabled={!canToggle || isPending}
              onClick={() => onToggle(account.id, nextDecision)}
              className={`inline-flex h-6 w-11 items-center rounded-full border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40 ${isReleased ? 'border-[var(--status-active-border)] bg-[var(--status-active-text)] justify-end' : 'border-[var(--border-default)] bg-[var(--surface-inset)] justify-start'}`}
            >
              <span className="mx-0.5 h-4 w-4 rounded-full bg-[var(--surface-card)] shadow-sm" />
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-[var(--color-surface-subtle)]">
          <td colSpan={6} className="p-3">
            <ProcessorAccountItemsPanel assets={account.assets} />
          </td>
        </tr>
      )}
    </>
  );
}
