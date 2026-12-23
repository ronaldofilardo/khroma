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

const LICENSE_AND_REL_CTES = Prisma.sql`
contract_charge_links AS (
  SELECT hw.serial_number, chi.charge_id
  FROM current_hw hw
  JOIN charge_items chi ON chi.contract_item_id = hw.id AND chi.deleted_at IS NULL
  UNION
  SELECT hw.serial_number, chi.charge_id
  FROM current_hw hw
  JOIN contract_items cs ON cs.parent_item_id = hw.id AND cs.deleted_at IS NULL AND cs.replaced_by_item_id IS NULL
  JOIN charge_items chi ON chi.contract_item_id = cs.id AND chi.deleted_at IS NULL
  UNION
  SELECT hw.serial_number, chi.charge_id
  FROM current_hw hw
  JOIN charge_item_contract_items cici ON cici.contract_item_id = hw.id
  JOIN charge_items chi ON chi.id = cici.charge_item_id AND chi.deleted_at IS NULL
  UNION
  SELECT hw.serial_number, chi.charge_id
  FROM current_hw hw
  JOIN contract_items cs ON cs.parent_item_id = hw.id AND cs.deleted_at IS NULL AND cs.replaced_by_item_id IS NULL
  JOIN charge_item_contract_items cici ON cici.contract_item_id = cs.id
  JOIN charge_items chi ON chi.id = cici.charge_item_id AND chi.deleted_at IS NULL
),
license_agg AS (
  SELECT
    ccl.serial_number,
    COUNT(DISTINCT ch.id)::int AS charge_count,
    BOOL_OR(ch.status = 'VENCIDA' OR (ch.status = 'EMITIDA' AND ch.paid_at IS NULL AND ch.due_date < NOW())) AS has_overdue,
    BOOL_OR(ch.status = 'EMITIDA' AND ch.integrator_reported_paid_at IS NOT NULL) AS has_reported,
    BOOL_OR(ch.status = 'EMITIDA' AND ch.boleto_sent_at IS NOT NULL) AS has_sent,
    BOOL_OR(ch.status = 'EMITIDA') AS has_open
  FROM contract_charge_links ccl
  LEFT JOIN charges ch ON ch.id = ccl.charge_id AND ch.deleted_at IS NULL AND ch.status NOT IN ('CANCELADA', 'ESTORNADA') AND ch.channel <> 'INTEGRADOR_ASAAS'
  GROUP BY ccl.serial_number
),`;

const BASE_REL_CTES = Prisma.sql`
latest_req AS (
  SELECT DISTINCT ON (erf.inventory_id)
    erf.inventory_id,
    er.request_code
  FROM equipment_request_fulfillments erf
  JOIN equipment_requests er ON er.id = erf.request_id
  WHERE erf.inventory_id IN (SELECT id FROM scoped_inventories)
  ORDER BY erf.inventory_id, erf.dispatched_at DESC
),
kit_child_count AS (
  SELECT parent_inventory_id AS parent_id, COUNT(*)::int AS child_count
  FROM equipment_inventories
  WHERE parent_inventory_id IN (SELECT id FROM scoped_inventories)
  GROUP BY parent_inventory_id
)`;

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

function buildInventoryScopeSql(scopeFilter?: TrackingScopeFilter, query?: StockTrackingQueryInput): Prisma.Sql {
  const clauses: Prisma.Sql[] = [];
  if (scopeFilter?.assignedOrgId) clauses.push(Prisma.sql`ei.assigned_org_id = ${scopeFilter.assignedOrgId}::uuid`);
  if (scopeFilter?.distributorOrgId) clauses.push(Prisma.sql`ei.distributor_org_id = ${scopeFilter.distributorOrgId}::uuid`);
  appendOptionalQueryScopeClauses(clauses, query);
  return clauses.length > 0 ? Prisma.join(clauses, ' AND ') : Prisma.sql`TRUE`;
}

export function buildTrackingSubCtes(
  scopeFilter?: TrackingScopeFilter,
  query?: StockTrackingQueryInput,
  includeLicenseAgg = true,
): Prisma.Sql {
  const scopeSql = buildInventoryScopeSql(scopeFilter, query);
  const licenseCte = includeLicenseAgg ? LICENSE_AND_REL_CTES : Prisma.empty;
  return Prisma.sql`
WITH scoped_inventories AS (
  SELECT
    ei.id, ei.serial_number, ei.product_id, ei.batch_id, ei.distributor_org_id,
    ei.assigned_org_id, ei.current_consumer_account_id, ei.parent_inventory_id,
    ei.status, ei.activation_status, ei.created_at
  FROM equipment_inventories ei
  WHERE ${scopeSql}
),
current_hw AS (
  SELECT DISTINCT ON (ci.serial_number)
    ci.id, ci.serial_number, ci.status, ci.activation_status, ci.latitude, ci.longitude
  FROM contract_items ci
  WHERE ci.serial_number IS NOT NULL
    AND ci.deleted_at IS NULL
    AND ci.replaced_by_item_id IS NULL
    AND ci.serial_number IN (SELECT serial_number FROM scoped_inventories)
  ORDER BY ci.serial_number, (ci.status = 'LIGADO') DESC, COALESCE(ci.installed_at, ci.created_at) DESC
),
child_agg AS (
  SELECT
    cs.parent_item_id AS hw_id,
    COUNT(*)::int AS svc_count,
    BOOL_OR(cs.activation_status = 'BLOQUEADO') AS has_blocked,
    BOOL_OR(cs.activation_status = 'ATIVO') AS has_active,
    BOOL_OR(cs.activation_status = 'AGUARDANDO_PAGAMENTO') AS has_awaiting_payment,
    BOOL_OR(cs.activation_status = 'AGUARDANDO_LOCALIZACAO') AS has_awaiting_location,
    BOOL_OR(cs.activation_status IN ('AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO')) AS has_pending
  FROM contract_items cs
  WHERE cs.parent_item_id IS NOT NULL
    AND cs.deleted_at IS NULL
    AND cs.replaced_by_item_id IS NULL
    AND cs.parent_item_id IN (SELECT id FROM current_hw)
  GROUP BY cs.parent_item_id
),
primary_comodato AS (
  SELECT DISTINCT ON (cci.inventory_id)
    cci.inventory_id, cci.status AS link_status, cc.id AS charge_id, cc.installments_count
  FROM comodato_charge_inventories cci
  JOIN comodato_charges cc ON cc.id = cci.comodato_charge_id AND cc.deleted_at IS NULL
  WHERE cci.status IN ('ACTIVE', 'RESERVED')
    AND cci.inventory_id IN (SELECT id FROM scoped_inventories)
  ORDER BY cci.inventory_id, (cci.status = 'ACTIVE') DESC, cci.linked_at DESC
),
comodato_agg AS (
  SELECT
    pc.inventory_id,
    CASE
      WHEN pc.link_status = 'RESERVED' THEN 'RESERVED'
      WHEN BOOL_OR(inst.status = 'VENCIDA' OR (inst.status = 'EMITIDA' AND inst.paid_at IS NULL AND inst.due_date < NOW())) THEN 'OVERDUE'
      WHEN GREATEST(pc.installments_count, COUNT(inst.id)::int) > 0
        AND COUNT(inst.id) FILTER (WHERE inst.status = 'PAGA')::int >= GREATEST(pc.installments_count, COUNT(inst.id)::int) THEN 'PAID_OFF'
      ELSE 'ACTIVE'
    END AS comodato_state
  FROM primary_comodato pc
  LEFT JOIN comodato_installments inst ON inst.comodato_charge_id = pc.charge_id AND inst.status NOT IN ('CANCELADA', 'ESTORNADA')
  GROUP BY pc.inventory_id, pc.link_status, pc.installments_count
),
${licenseCte}
${BASE_REL_CTES}`;
}
