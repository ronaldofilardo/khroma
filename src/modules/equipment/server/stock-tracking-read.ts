import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Permission } from '@/server/permissions';
import type { Session } from '@/server/session';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { stockTrackingQuerySchema, type StockTrackingQueryInput } from '../stock-tracking-schemas';
import { indexChargesByContractId } from './stock-tracking-charge-index';
import { hydrateTrackingPageRecords } from './stock-tracking-hydrate-repository';
import { queryStockTrackingKpis, queryStockTrackingPageIds, type TrackingScopeFilter } from './stock-tracking-list-repository';
import { mapInventoryToTrackingRow } from './stock-tracking-row-mapper';
import type { StockTrackingPageDto } from './stock-tracking-types';

type ExecutionConfig = {
  readonly permission: Permission;
  readonly scopeFilter?: TrackingScopeFilter;
  readonly includeSupplier: boolean;
  readonly includeLocation: boolean;
};

export async function executeStockTrackingTx(
  tx: TenantTransaction,
  query: StockTrackingQueryInput,
  config: Omit<ExecutionConfig, 'permission'>,
): Promise<StockTrackingPageDto> {
  const [{ ids, totalCount }, kpis] = await Promise.all([
    queryStockTrackingPageIds(tx, query, config.scopeFilter),
    queryStockTrackingKpis(tx, config.scopeFilter),
  ]);
  const hydrated = await hydrateTrackingPageRecords(tx, ids, { includeSupplier: config.includeSupplier, includeLocation: config.includeLocation });
  const invById = new Map(hydrated.inventories.map((rec) => [rec.id, rec]));
  const chargesByContract = indexChargesByContractId(hydrated.charges);
  const referenceNow = new Date();
  const rows = ids
    .map((id) => invById.get(id))
    .filter((rec): rec is NonNullable<typeof rec> => Boolean(rec))
    .map((rec) => mapInventoryToTrackingRow(rec, hydrated.contracts, chargesByContract, referenceNow, config.includeLocation));
  return {
    rows, totalCount, page: query.page, pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / query.pageSize)),
    kpis, fetchedAtIso: referenceNow.toISOString(),
  };
}

function runStockTrackingQuery(session: Session, query: StockTrackingQueryInput, config: ExecutionConfig): Promise<StockTrackingPageDto> {
  return executeTenantTransaction(session, config.permission, (tx) => executeStockTrackingTx(tx, query, config));
}

export async function listStockTracking(session: Session, rawInput: Partial<StockTrackingQueryInput> = {}): Promise<StockTrackingPageDto> {
  assertAuthorized(session, 'equipment:stock-read');
  const query = stockTrackingQuerySchema.parse(rawInput);
  return runStockTrackingQuery(session, query, { permission: 'equipment:stock-read', includeSupplier: true, includeLocation: true });
}

export async function listIntegratorStockTracking(session: Session, rawInput: Partial<StockTrackingQueryInput> = {}): Promise<StockTrackingPageDto> {
  assertAuthorized(session, 'equipment:receive');
  if (session.role !== 'INTEGRADOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao painel de estoque do integrador.');
  }
  const parsed = stockTrackingQuerySchema.parse(rawInput);
  return runStockTrackingQuery(
    session,
    { ...parsed, distributorId: undefined, integratorId: undefined, locationPrecision: undefined },
    { permission: 'equipment:receive', scopeFilter: { assignedOrgId: session.organizationId }, includeSupplier: false, includeLocation: false },
  );
}

export async function listDistributorStockTracking(session: Session, rawInput: Partial<StockTrackingQueryInput> = {}): Promise<StockTrackingPageDto> {
  assertAuthorized(session, 'equipment:request:manage');
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao painel de estoque do distribuidor.');
  }
  const parsed = stockTrackingQuerySchema.parse(rawInput);
  return runStockTrackingQuery(
    session,
    { ...parsed, distributorId: undefined, locationPrecision: undefined },
    { permission: 'equipment:request:manage', scopeFilter: { distributorOrgId: session.organizationId }, includeSupplier: false, includeLocation: false },
  );
}
