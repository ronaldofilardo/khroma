import { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { StockKitRole } from '../domain/stock-tracking-stage-types';
import type { StockTrackingQueryInput } from '../stock-tracking-schemas';
import { TRACKING_BASE_CTE } from './stock-tracking-cte-repository';
import type { StockTrackingKpisDto } from './stock-tracking-types';

export type TrackingScopeFilter = {
  readonly assignedOrgId?: string;
  readonly distributorOrgId?: string;
};

type PagedIdRow = { readonly id: string; readonly total_count: number };
type KpiQueryRow = {
  readonly total: number;
  readonly central_stock: number;
  readonly in_transit: number;
  readonly with_partner: number;
  readonly in_transit_manager?: number;
  readonly with_manager?: number;
  readonly with_integrators?: number;
  readonly active_at_client: number;
  readonly installed_awaiting_license: number;
  readonly comodato_attention: number;
  readonly license_overdue: number;
  readonly alert_count: number;
  readonly rma_count?: number;
  readonly written_off_count?: number;
};

const EMPTY_KPIS: StockTrackingKpisDto = {
  total: 0, centralStock: 0, inTransit: 0, withPartner: 0,
  inTransitManager: 0, withManager: 0, withIntegrators: 0,
  activeAtClient: 0, installedAwaitingLicense: 0, comodatoAttention: 0,
  licenseOverdue: 0, alertCount: 0, rmaCount: 0, writtenOffCount: 0,
};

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

function buildScopeClause(scopeFilter?: TrackingScopeFilter): Prisma.Sql {
  if (scopeFilter?.assignedOrgId) return Prisma.sql`assigned_org_id = ${scopeFilter.assignedOrgId}::uuid`;
  if (scopeFilter?.distributorOrgId) return Prisma.sql`distributor_org_id = ${scopeFilter.distributorOrgId}::uuid`;
  return Prisma.sql`TRUE`;
}

function buildSearchClause(search: string): Prisma.Sql {
  const like = `%${search}%`;
  return Prisma.sql`(serial_number ILIKE ${like} OR parent_serial_number ILIKE ${like} OR latest_request_code ILIKE ${like} OR batch_code ILIKE ${like} OR supplier_invoice_number ILIKE ${like} OR supplier_name ILIKE ${like} OR product_code ILIKE ${like} OR product_name ILIKE ${like} OR consumer_name ILIKE ${like} OR dist_name ILIKE ${like} OR int_name ILIKE ${like})`;
}

function appendSimulatorFilterClauses(clauses: Prisma.Sql[], query: StockTrackingQueryInput): void {
  if (query.inventoryStatus) clauses.push(Prisma.sql`inventory_status::text = ${query.inventoryStatus}`);
  if (query.activationStatus) clauses.push(Prisma.sql`effective_activation_status = ${query.activationStatus}`);
  if (query.locationPrecision) clauses.push(Prisma.sql`location_precision = ${query.locationPrecision}`);
}

function buildFilterClauses(query: StockTrackingQueryInput, scopeFilter?: TrackingScopeFilter): Prisma.Sql {
  const clauses: Prisma.Sql[] = [buildScopeClause(scopeFilter), BUCKET_SQL[query.bucket]];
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
  const whereSql = buildFilterClauses(query, scopeFilter);
  const offset = (query.page - 1) * query.pageSize;
  const rows = await tx.$queryRaw<PagedIdRow[]>(Prisma.sql`
    ${TRACKING_BASE_CTE}
    SELECT id::text, COUNT(*) OVER()::int AS total_count
    FROM projected
    WHERE ${whereSql}
    ORDER BY created_at DESC, id ASC
    LIMIT ${query.pageSize} OFFSET ${offset}
  `);
  return { ids: rows.map((row) => row.id), totalCount: rows[0]?.total_count ?? 0 };
}

export async function queryStockTrackingKpis(
  tx: TenantTransaction,
  scopeFilter?: TrackingScopeFilter,
): Promise<StockTrackingKpisDto> {
  const scopeSql = buildScopeClause(scopeFilter);
  const rows = await tx.$queryRaw<KpiQueryRow[]>(Prisma.sql`
    ${TRACKING_BASE_CTE}
    SELECT
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE lifecycle_stage = 'CENTRAL_STOCK')::int AS central_stock,
      COUNT(*) FILTER (WHERE lifecycle_stage IN ('IN_TRANSIT_MANAGER', 'IN_TRANSIT_INTEGRATOR'))::int AS in_transit,
      COUNT(*) FILTER (WHERE lifecycle_stage IN ('WITH_MANAGER', 'WITH_INTEGRATOR'))::int AS with_partner,
      COUNT(*) FILTER (WHERE lifecycle_stage = 'IN_TRANSIT_MANAGER')::int AS in_transit_manager,
      COUNT(*) FILTER (WHERE lifecycle_stage = 'WITH_MANAGER')::int AS with_manager,
      COUNT(*) FILTER (WHERE lifecycle_stage IN ('IN_TRANSIT_INTEGRATOR', 'WITH_INTEGRATOR'))::int AS with_integrators,
      COUNT(*) FILTER (WHERE lifecycle_stage = 'ACTIVE_AT_CLIENT')::int AS active_at_client,
      COUNT(*) FILTER (WHERE lifecycle_stage = 'INSTALLED_AWAITING_LICENSE')::int AS installed_awaiting_license,
      COUNT(*) FILTER (WHERE comodato_state IN ('RESERVED', 'OVERDUE'))::int AS comodato_attention,
      COUNT(*) FILTER (WHERE license_state = 'OVERDUE')::int AS license_overdue,
      COUNT(*) FILTER (WHERE lifecycle_stage IN ('DATA_INCONSISTENCY', 'BLOCKED_DELINQUENCY', 'RMA'))::int AS alert_count,
      COUNT(*) FILTER (WHERE lifecycle_stage = 'RMA')::int AS rma_count,
      COUNT(*) FILTER (WHERE lifecycle_stage = 'WRITTEN_OFF')::int AS written_off_count
    FROM projected
    WHERE ${scopeSql}
  `);
  const rec = rows[0];
  if (!rec) return EMPTY_KPIS;
  return {
    total: rec.total, centralStock: rec.central_stock, inTransit: rec.in_transit, withPartner: rec.with_partner,
    inTransitManager: Number(rec.in_transit_manager ?? 0), withManager: Number(rec.with_manager ?? 0),
    withIntegrators: Number(rec.with_integrators ?? 0), activeAtClient: rec.active_at_client,
    installedAwaitingLicense: rec.installed_awaiting_license, comodatoAttention: rec.comodato_attention,
    licenseOverdue: rec.license_overdue, alertCount: rec.alert_count,
    rmaCount: Number(rec.rma_count ?? 0), writtenOffCount: Number(rec.written_off_count ?? 0),
  };
}
