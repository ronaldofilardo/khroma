'use client';

import { Badge } from '@/design-system/primitives/badge';
import { KhromaBrandMark } from '@/design-system/primitives/khroma-brand-mark';
import { PainelAccountMenu } from '@/app/painel/components/painel-account-menu';

type EstoquistaHeaderProps = {
  readonly organizationName?: string;
  readonly userEmail: string;
};

/** Cabeçalho mobile-first do Estoquista com ação neutra de saída fora da zona de polegar. */
export function EstoquistaHeader({ organizationName, userEmail }: EstoquistaHeaderProps) {
  return (
    <header className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-3">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <KhromaBrandMark size="sm" />
          <Badge tone="neutral">Estoquista</Badge>
          {organizationName && (
            <span className="hidden truncate text-xs text-[var(--text-secondary)] sm:inline">
              {organizationName}
            </span>
          )}
        </div>

        <PainelAccountMenu userEmail={userEmail} />
      </div>
    </header>
  );
}
