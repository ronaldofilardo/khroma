import type { Session } from '@/server/session';
import { queryGestorHealthPage } from '@/modules/billing/server/gestor-health-paged-repository';
import { SaudeFinanceiraTabs } from './saude-financeira-tabs';

export async function SaudeFinanceiraContent({
  session,
  initialTab,
  filtro,
  faixa,
  integradorId,
}: {
  readonly session: Session;
  readonly initialTab: 'clientes' | 'integradores';
  readonly filtro?: string;
  readonly faixa?: string;
  readonly integradorId?: string;
}) {
  const initialPage = await queryGestorHealthPage(session, {
    tab: initialTab,
    page: 1,
    pageSize: 25,
    filtro,
    faixa,
    integradorId,
  });

  return (
    <SaudeFinanceiraTabs
      initialPage={initialPage}
      filtro={filtro}
      faixa={faixa}
      integradorId={integradorId}
    />
  );
}
