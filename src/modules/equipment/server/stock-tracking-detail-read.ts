import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { mapStockSerialDetail } from './stock-tracking-detail-mapper';
import { fetchStockSerialDetailRecords } from './stock-tracking-detail-repository';
import type { StockSerialDetailDto } from './stock-tracking-detail-types';

export async function getStockSerialDetail(
  session: Session,
  serialNumber: string,
): Promise<StockSerialDetailDto> {
  assertAuthorized(session, 'equipment:stock-read');
  return executeTenantTransaction(session, 'equipment:stock-read', async (tx) => {
    const bundle = await fetchStockSerialDetailRecords(tx, serialNumber.trim(), { includeSupplier: true });
    if (!bundle) throw new NotFoundError('Equipamento não encontrado no inventário.');
    return mapStockSerialDetail(bundle, new Date());
  });
}

export async function getIntegratorStockSerialDetail(
  session: Session,
  serialNumber: string,
): Promise<StockSerialDetailDto> {
  assertAuthorized(session, 'equipment:receive');
  if (session.role !== 'INTEGRADOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao painel de estoque do integrador.');
  }
  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    const bundle = await fetchStockSerialDetailRecords(tx, serialNumber.trim(), {
      scopeFilter: { assignedOrgId: session.organizationId },
      includeSupplier: false,
    });
    if (!bundle) throw new NotFoundError('Equipamento não encontrado no seu estoque.');
    return mapStockSerialDetail(bundle, new Date());
  });
}

export async function getDistributorStockSerialDetail(
  session: Session,
  serialNumber: string,
): Promise<StockSerialDetailDto> {
  assertAuthorized(session, 'equipment:request:manage');
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao painel de estoque do distribuidor.');
  }
  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const bundle = await fetchStockSerialDetailRecords(tx, serialNumber.trim(), {
      scopeFilter: { managerOrgId: session.organizationId },
      includeSupplier: false,
      includeChargeAmounts: session.role === 'SUPORTE',
    });
    if (!bundle) throw new NotFoundError('Equipamento não encontrado na sua carteira regional.');
    return mapStockSerialDetail(bundle, new Date());
  });
}
