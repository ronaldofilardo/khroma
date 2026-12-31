import { Prisma } from '@prisma/client';
import type { StockTrackingQueryInput } from '../stock-tracking-schemas';
import type { TrackingScopeFilter } from './stock-tracking-types';

const BUCKET_STATUS_PUSHDOWN: Partial<Record<StockTrackingQueryInput['bucket'], readonly string[]>> = {
  CENTRAL_STOCK: ['EM_ESTOQUE'],
  IN_TRANSIT: ['EM_TRANSITO_GESTOR', 'EM_TRANSITO_INTEGRADOR'],
  WITH_PARTNER: ['ESTOQUE_GESTOR', 'CONSIGNADO_INTEGRADOR'],
  IN_TRANSIT_MANAGER: ['EM_TRANSITO_GESTOR'],
  WITH_MANAGER: ['ESTOQUE_GESTOR'],
  WITH_INTEGRATORS: ['EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR'],
  RMA: ['RMA_DEFEITO'],
  WRITTEN_OFF: ['BAIXADO'],
};

function appendOptionalQueryScopeClauses(clauses: Prisma.Sql[], query?: StockTrackingQueryInput): void {
  if (!query) return;
  if (query.productId) clauses.push(Prisma.sql`ei.product_id = ${query.productId}::uuid`);
  if (query.distributorId) clauses.push(Prisma.sql`ei.distributor_org_id = ${query.distributorId}::uuid`);
  if (query.integratorId) clauses.push(Prisma.sql`ei.assigned_org_id = ${query.integratorId}::uuid`);
  if (query.inventoryStatus) clauses.push(Prisma.sql`ei.status::text = ${query.inventoryStatus}`);
  const pushedStatuses = BUCKET_STATUS_PUSHDOWN[query.bucket];
  if (pushedStatuses?.length) {
    clauses.push(Prisma.sql`ei.status::text IN (${Prisma.join(pushedStatuses.map((status) => Prisma.sql`${status}`))})`);
  }
}

export function buildInventoryScopeSql(scopeFilter?: TrackingScopeFilter, query?: StockTrackingQueryInput): Prisma.Sql {
  const clauses: Prisma.Sql[] = [];
  if (scopeFilter?.assignedOrgId) clauses.push(Prisma.sql`ei.assigned_org_id = ${scopeFilter.assignedOrgId}::uuid`);
  if (scopeFilter?.distributorOrgId) clauses.push(Prisma.sql`ei.distributor_org_id = ${scopeFilter.distributorOrgId}::uuid`);
  if (scopeFilter?.managerOrgId) {
    clauses.push(
      Prisma.sql`(ei.distributor_org_id = ${scopeFilter.managerOrgId}::uuid OR EXISTS (SELECT 1 FROM organizations o WHERE o.id = ei.assigned_org_id AND o.manager_id = ${scopeFilter.managerOrgId}::uuid))`,
    );
  }
  appendOptionalQueryScopeClauses(clauses, query);
  return clauses.length > 0 ? Prisma.join(clauses, ' AND ') : Prisma.sql`TRUE`;
}
