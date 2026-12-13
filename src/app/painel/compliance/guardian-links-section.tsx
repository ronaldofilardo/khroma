'use client';

import type { FormState } from '@/lib/form-state';
import type { GuardianLinkItem } from './compliance-types';
import { GuardianLinkForm } from './guardian-link-form';
import { GuardianLinksTable } from './guardian-links-table';

export function GuardianLinksSection({
  guardianLinks,
  guardianState,
  guardianAction,
  isGuardianPending,
}: {
  readonly guardianLinks: readonly GuardianLinkItem[];
  readonly guardianState: FormState;
  readonly guardianAction: (payload: FormData) => void;
  readonly isGuardianPending: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
        Proteção de Menores & Responsáveis Legais (§6.9, Q-10)
      </h2>

      {guardianState.ok && guardianState.message && (
        <div className="rounded bg-[var(--status-active-surface)] p-3 text-sm text-[var(--status-active-text)]">{guardianState.message}</div>
      )}
      {!guardianState.ok && guardianState.message && (
        <div className="rounded bg-[var(--status-danger-surface)] p-3 text-sm text-[var(--status-danger-text)]">{guardianState.message}</div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <GuardianLinkForm
          guardianAction={guardianAction}
          isGuardianPending={isGuardianPending}
        />
        <GuardianLinksTable guardianLinks={guardianLinks} />
      </div>
    </div>
  );
}
