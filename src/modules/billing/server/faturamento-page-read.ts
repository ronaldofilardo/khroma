import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import type { FaturamentoFilters } from '@/modules/billing/domain/faturamento-types';
import { queryFaturamentoPanelTx } from './faturamento-panel-read-service';
import { queryScopedComodatoChargesTx } from './comodato-admin-read';

/**
 * Carrega os dados da página /painel/faturamento em 1 única transação tenant
 * (R-50), validando todas as permissões RBAC antes de abrir a transação (R-09).
 */
export async function loadFaturamentoPageData<TSuporteHub>(
  session: Session,
  filters: FaturamentoFilters,
  loadSuporteExtras?: (tx: TenantTransaction) => Promise<TSuporteHub | null>,
) {
  assertAuthorized(session, 'billing:read');
  if (!['SUPORTE', 'GESTOR', 'INTEGRADOR'].includes(session.scope)) {
    throw new ForbiddenError('Acesso restrito ao painel de faturamento.');
  }

  const isSuporte = session.role === 'SUPORTE';
  if (isSuporte && loadSuporteExtras) {
    assertAuthorized(session, 'closing:generate');
    assertAuthorized(session, 'closing:dispute:resolve');
  }

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const [panelData, comodatoBoletos, suporteHub] = await Promise.all([
      queryFaturamentoPanelTx(tx, session, filters),
      queryScopedComodatoChargesTx(tx, session),
      isSuporte && loadSuporteExtras ? loadSuporteExtras(tx) : Promise.resolve(null),
    ]);

    return { panelData, comodatoBoletos, suporteHub };
  });
}
