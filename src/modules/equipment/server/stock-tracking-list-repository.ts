import { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { StockKitRole } from '../domain/stock-tracking-stage-types';
import type { StockTrackingQueryInput } from '../stock-tracking-schemas';
import { buildTrackingBaseCte } from './stock-tracking-cte-repository';
import type { TrackingScopeFilter } from './stock-tracking-types';

export type { TrackingScopeFilter } from './stock-tracking-types';

type PagedIdRow = { readonly id: string; readonly total_count: number };

const BUCKET_SQL: Record<StockTrackingQueryInput['bucket'], Prisma.Sql> = {
  ALL: Prisma.sql`TRUE`,
  CENTRAL_STOCK: Prisma.sql`lifecycle_stage = 'CENTRAL_STOCK'`,
  IN_TRANSIT: Prisma.sql`lifecycle_stage IN ('IN_TRANSIT_MANAGER', 'IN_TRANSIT_INTEGRATOR')`,
  WITH_PARTNER: Prisma.sql`lifecycle_stage IN ('WITH_MANAGER', 'WITH_INTEGRATOR')`,
  IN_TRANSIT_MANAGER: Prisma.sql`lifecycle_stage = 'IN_TRANSIT_MANAGER'`,
  WITH_MANAGER: Prisma.sql`lifecycle_stage = 'WITH_MANAGER'`,
  WITH_INTEGRATORS: Prisma.sql`lifecycle_stage IN ('IN_TRANSIT_INTEGRATOR', 'WITH_INTEGRATOR')`,
  ACTIVE_AT_CLIENT: Prisma.sql`lifecycle_stage = 'ACTIVE_AT_CLIENT'`,
  INSTALLED_AWAITING_LICENSE: Prisma.sql`lifecycle_stage = 'INSTALLED_AWAITING_LICENSE'`,
  COMODATO_ATTENTION: Prisma.sql`comodato_state IN ('RESERVED', 'OVERDUE')`,
  LICENSE_OVERDUE: Prisma.sql`license_state = 'OVERDUE'`,
  ALERT: Prisma.sql`lifecycle_stage IN ('DATA_INCONSISTENCY', 'BLOCKED_DELINQUENCY', 'RMA')`,
  RMA: Prisma.sql`lifecycle_stage = 'RMA'`,
  WRITTEN_OFF: Prisma.sql`lifecycle_stage = 'WRITTEN_OFF'`,
};

const KIT_ROLE_SQL: Record<StockKitRole, Prisma.Sql> = {
  STANDALONE: Prisma.sql`kit_role = 'STANDALONE'`,
  KIT_PARENT: Prisma.sql`kit_role = 'KIT_PARENT'`,
  KIT_COMPONENT: Prisma.sql`kit_role = 'KIT_COMPONENT'`,
};

function buildSearchClause(search: string): Prisma.Sql {
  const like = `%${search}%`;
  return Prisma.sql`(serial_number ILIKE ${like} OR parent_serial_number ILIKE ${like} OR latest_request_code ILIKE ${like} OR batch_code ILIKE ${like} OR supplier_invoice_number ILIKE ${like} OR supplier_name ILIKE ${like} OR product_code ILIKE ${like} OR product_name ILIKE ${like} OR consumer_name ILIKE ${like} OR dist_name ILIKE ${like} OR int_name ILIKE ${like})`;
}

function appendSimulatorFilterClauses(clauses: Prisma.Sql[], query: StockTrackingQueryInput): void {
  if (query.inventoryStatus) clauses.push(Prisma.sql`inventory_status::text = ${query.inventoryStatus}`);
  if (query.activationStatus) clauses.push(Prisma.sql`effective_activation_status = ${query.activationStatus}`);
  if (query.locationPrecision) clauses.push(Prisma.sql`location_precision = ${query.locationPrecision}`);
}

function buildFilterClauses(query: StockTrackingQueryInput): Prisma.Sql {
  const clauses: Prisma.Sql[] = [BUCKET_SQL[query.bucket]];
  if (query.stage) clauses.push(Prisma.sql`lifecycle_stage = ${query.stage}`);
  if (query.kitRole) clauses.push(KIT_ROLE_SQL[query.kitRole]);
  if (query.comodatoState) clauses.push(Prisma.sql`comodato_state = ${query.comodatoState}`);
  if (query.licenseState) clauses.push(Prisma.sql`license_state = ${query.licenseState}`);
  if (query.productId) clauses.push(Prisma.sql`product_id = ${query.productId}::uuid`);
  if (query.distributorId) clauses.push(Prisma.sql`distributor_org_id = ${query.distributorId}::uuid`);
  if (query.integratorId) clauses.push(Prisma.sql`assigned_org_id = ${query.integratorId}::uuid`);
  if (query.batchCode) clauses.push(Prisma.sql`batch_code = ${query.batchCode}`);
  if (query.search) clauses.push(buildSearchClause(query.search));
  appendSimulatorFilterClauses(clauses, query);
  return Prisma.join(clauses, ' AND ');
}

export async function queryStockTrackingPageIds(
  tx: TenantTransaction,
  query: StockTrackingQueryInput,
  scopeFilter?: TrackingScopeFilter,
) {
  const includeLicenseAgg = Boolean(query.licenseState || query.bucket === 'LICENSE_OVERDUE');
  const baseCte = buildTrackingBaseCte(scopeFilter, query, includeLicenseAgg);
  const whereSql = buildFilterClauses(query);
  const offset = (query.page - 1) * query.pageSize;
  const rows = await tx.$queryRaw<PagedIdRow[]>(Prisma.sql`
    ${baseCte}
    SELECT id::text, COUNT(*) OVER()::int AS total_count
    FROM projected
    WHERE ${whereSql}
    ORDER BY created_at DESC, id ASC
    LIMIT ${query.pageSize} OFFSET ${offset}
  `);
  return { ids: rows.map((row) => row.id), totalCount: rows[0]?.total_count ?? 0 };
}
