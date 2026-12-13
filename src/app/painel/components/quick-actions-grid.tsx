import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { getQuickActions } from '@/app/painel/components/quick-actions-config';

/** Atalhos de operação filtrados pelo perfil. Some quando o perfil não tem ações. */
export function QuickActionsGrid({ role }: { readonly role: string }) {
  const actions = getQuickActions(role);
  if (actions.length === 0) return null;

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-6">
      <Heading as="h2" variant="h3" className="mb-4">
        Ações Rápidas de Operação
      </Heading>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {actions.map((action) => (
          <Link
            key={action.href + action.title}
            href={action.href}
            className="flex flex-col rounded border p-4 transition-colors hover:bg-[var(--color-surface-subtle)]"
          >
            <span className="font-semibold text-[var(--color-text-primary)]">{action.title}</span>
            <span className="mt-1 text-xs text-[var(--color-text-secondary)]">{action.description}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
