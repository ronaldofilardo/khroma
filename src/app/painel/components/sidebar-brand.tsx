import { Badge } from '@/design-system/primitives/badge';
import { KhromaBrandMark } from '@/design-system/primitives/khroma-brand-mark';

type SidebarBrandProps = {
  readonly roleBadgeLabel: string;
  readonly organizationName?: string;
  readonly isDistributor?: boolean;
  readonly onClose: () => void;
};

/** Cabeçalho da sidebar: marca oficial KHROMA, papel e organização. */
export function SidebarBrand({
  roleBadgeLabel,
  organizationName,
  isDistributor,
  onClose,
}: SidebarBrandProps) {
  return (
    <div className="mb-6 border-b border-[var(--border-subtle)] pb-4">
      <div className="flex items-center justify-between gap-2">
        <KhromaBrandMark size="sm" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar menu"
          className="pointer-fine:lg:hidden rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-inset)] hover:text-[var(--text-primary)]"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Badge tone="neutral">{roleBadgeLabel}</Badge>
        {isDistributor && <Badge tone="notice" size="xs">Distribuidor Autorizado</Badge>}
      </div>

      {organizationName && (
        <div className="mt-2 truncate text-xs font-medium text-[var(--text-secondary)]">
          {organizationName}
        </div>
      )}
    </div>
  );
}
