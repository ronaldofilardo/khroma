'use client';

import { Badge } from '@/design-system/primitives/badge';
import { KhromaBrandMark } from '@/design-system/primitives/khroma-brand-mark';
import { PainelAccountMenu } from '@/app/painel/components/painel-account-menu';

type ProcessadorHeaderProps = {
  readonly organizationName?: string;
  readonly userEmail: string;
};

export function ProcessadorHeader({ organizationName, userEmail }: ProcessadorHeaderProps) {
  return (
    <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <KhromaBrandMark size="sm" />
          <Badge tone="neutral">Processador</Badge>
          {organizationName && (
            <span className="hidden truncate text-xs text-[var(--text-secondary)] sm:inline">
              {organizationName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <PainelAccountMenu userEmail={userEmail} />
        </div>
      </div>
    </header>
  );
}
