import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { KhromaChevron } from '@/design-system/primitives/khroma-chevron';

export type CoordenadorOverviewProps = {
  readonly totalLeads: number;
  readonly openLeads: number;
  readonly convertedLeads: number;
};

/** Visão inicial dedicada ao Coordenador: acompanhamento (somente leitura) dos leads regionais. */
export function CoordenadorOverview({
  totalLeads,
  openLeads,
  convertedLeads,
}: CoordenadorOverviewProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading as="h1" variant="h2">
            Acompanhamento de leads regionais
          </Heading>
          <Text tone="secondary" className="mt-1">
            Consulte os contatos recebidos pela carteira regional (visão somente leitura).
          </Text>
        </div>
        <Link
          href="/painel/meus-leads"
          className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--accent-brand)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] transition-colors hover:bg-[var(--accent-brand-hover)]"
        >
          <span>Abrir leads da região</span>
          <KhromaChevron />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Leads na região</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
            {totalLeads}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Total atribuído à carteira</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Em aberto</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--status-pending-text)]">
            {openLeads}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Em acompanhamento pelo Gestor/Integrador</div>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
          <div className="text-xs font-medium text-[var(--text-muted)]">Convertidos</div>
          <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--status-active-text)]">
            {convertedLeads}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Leads convertidos em conta</div>
        </div>
      </div>
    </div>
  );
}
