'use client';

type EstoquistaHeaderProps = {
  readonly organizationName?: string;
  readonly userEmail: string;
};

export function EstoquistaHeader({ organizationName, userEmail }: EstoquistaHeaderProps) {
  return (
    <header className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
            KHROMA CRM
          </span>
          <span className="rounded bg-[var(--color-primary)] px-2 py-0.5 text-xs font-semibold text-[var(--color-primary-contrast)]">
            ESTOQUISTA
          </span>
        </div>
        <div className="text-right text-xs text-[var(--color-text-secondary)]">
          {organizationName && <div className="font-semibold text-gray-900">{organizationName}</div>}
          <div className="truncate max-w-[200px] sm:max-w-none">
            Operador: <strong>{userEmail}</strong>
          </div>
        </div>
      </div>
    </header>
  );
}
