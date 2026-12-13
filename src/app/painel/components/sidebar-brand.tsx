import { Badge } from '@/design-system/primitives/badge';

type SidebarBrandProps = {
  readonly roleBadgeLabel: string;
  readonly userEmail: string;
  readonly organizationName?: string;
  readonly isDistributor?: boolean;
  readonly onClose: () => void;
};

/** Cabeçalho da sidebar: marca, papel, organização e operador. */
export function SidebarBrand({
  roleBadgeLabel,
  userEmail,
  organizationName,
  isDistributor,
  onClose,
}: SidebarBrandProps) {
  return (
    <div className="mb-6 border-b border-[var(--color-border-strong)] pb-4">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
          KHROMA CRM
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar menu"
          className="pointer-fine:lg:hidden -mt-1 rounded p-1 text-[var(--color-text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--color-text-primary)]"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <Badge tone="brand">{roleBadgeLabel}</Badge>
        {isDistributor && <Badge tone="notice" size="xs">Distribuidor Autorizado</Badge>}
      </div>

      <div className="mt-3 text-xs text-[var(--color-text-secondary)]">
        {organizationName && (
          <div className="font-semibold text-[var(--color-text-primary)]">{organizationName}</div>
        )}
        <div>Operador: <strong className="break-all">{userEmail}</strong></div>
      </div>
    </div>
  );
}
