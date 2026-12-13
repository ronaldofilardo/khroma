'use client';

import Link from 'next/link';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import type { IntegratorAssetsSummaryDto } from '@/modules/hierarchy/server/integrator-assets-dto';

export function InventoryHeader({
  summary,
}: {
  readonly summary: IntegratorAssetsSummaryDto;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-[var(--color-border-subtle)] pb-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
          <Link href="/painel" className="hover:text-[var(--color-text-primary)] transition-colors">
            Painel
          </Link>
          <span>/</span>
          <Link href="/painel/gestores" className="hover:text-[var(--color-text-primary)] transition-colors">
            Gestores
          </Link>
          <span>/</span>
          <span className="text-[var(--color-text-secondary)]">
            {summary.managerName ?? 'Aguardando Atribuição'}
          </span>
          <span>/</span>
          <span className="font-semibold text-[var(--color-text-primary)]">
            {summary.integratorName}
          </span>
        </nav>

        <Link
          href="/painel/gestores"
          className="inline-flex items-center gap-1 rounded-md border border-[var(--color-border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--surface-inset)] transition-colors"
        >
          ← Voltar para Gestores
        </Link>
      </div>

      <div className="flex flex-col gap-1">
        <Heading as="h1" variant="h2">
          Inventário de Equipamentos — {summary.integratorName}
        </Heading>
        <Text tone="secondary" className="text-xs">
          Rastreabilidade de hardware, serviços acoplados e geolocalização no cliente.
        </Text>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--surface-card)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Total Hardware
          </div>
          <div className="mt-1 text-lg font-bold text-[var(--color-text-primary)]">
            {summary.totalHardwares}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--status-active-border)] bg-[var(--status-active-surface)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--status-active-text)]">
            Equipamentos Ativos
          </div>
          <div className="mt-1 text-lg font-bold text-[var(--status-active-text)]">
            {summary.activeHardwares}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--surface-card)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Total Serviços
          </div>
          <div className="mt-1 text-lg font-bold text-[var(--color-text-primary)]">
            {summary.totalServices}
          </div>
        </div>

        <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--status-info-text)]">
            Serviços Ativos
          </div>
          <div className="mt-1 text-lg font-bold text-[var(--status-info-text)]">
            {summary.activeServices}
          </div>
        </div>
      </div>
    </div>
  );
}
