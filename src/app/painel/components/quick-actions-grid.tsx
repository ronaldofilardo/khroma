import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { KhromaChevron } from '@/design-system/primitives/khroma-chevron';
import { getQuickActions } from '@/app/painel/components/quick-actions-config';

/** Atalhos de operação filtrados pelo perfil. Some quando o perfil não tem ações. */
export function QuickActionsGrid({ role }: { readonly role: string }) {
  const actions = getQuickActions(role);
  if (actions.length === 0) return null;

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6">
      <Heading as="h2" variant="h3" className="mb-4">
        Ações rápidas de operação
      </Heading>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {actions.map((action) => (
          <Link
            key={action.href + action.title}
            href={action.href}
            className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-subtle)] p-4 transition-colors hover:border-[var(--accent-brand-text)] hover:bg-[var(--surface-card)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">{action.title}</span>
              <KhromaChevron className="text-[var(--accent-brand-text)]" />
            </div>
            <span className="text-xs text-[var(--text-secondary)]">{action.description}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
