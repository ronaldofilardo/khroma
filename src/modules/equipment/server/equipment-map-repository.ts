import { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { EquipmentStatus } from '../domain/equipment-status';
import type { RawMapEquipmentRow } from '../domain/equipment-map-location';
import type { MapOrgOption } from '../domain/equipment-map-types';
import type { ActivationStateValue } from '../domain/stock-tracking-stage-types';
import type { EquipmentMapQueryInput } from '../equipment-map-schemas';

const MAP_QUERY_LIMIT = 5000;

type SqlMapRow = {
  readonly id: string;
  readonly serial_number: string;
  readonly product_code: string;
  readonly product_name: string;
  readonly inventory_status: EquipmentStatus;
  readonly effective_activation_status: ActivationStateValue | null;
  readonly consumer_account_id: string | null;
  readonly consumer_name: string | null;
  readonly consumer_cep: string | null;
  readonly assigned_org_id: string | null;
  readonly integrator_name: string | null;
  readonly integrator_cep: string | null;
  readonly distributor_org_id: string | null;
  readonly distributor_name: string | null;
  readonly distributor_cep: string | null;
  readonly installation_location_id: string | null;
  readonly installation_location_name: string | null;
  readonly contract_lat: string | number | null;
  readonly contract_lng: string | number | null;
  readonly contract_accuracy: number | null;
  readonly location_lat: string | number | null;
  readonly location_lng: string | number | null;
  readonly location_accuracy: number | null;
};

function toNum(val: string | number | null | undefined): number | null {
  if (val == null) return null;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildWhereClause(query: EquipmentMapQueryInput): Prisma.Sql {
  const clauses: Prisma.Sql[] = [Prisma.sql`TRUE`];
  if (query.locationKind === 'CLIENT') clauses.push(Prisma.sql`ei.current_consumer_account_id IS NOT NULL`);
  if (query.locationKind === 'INTEGRATOR') clauses.push(Prisma.sql`(ei.current_consumer_account_id IS NULL AND ei.status IN ('CONSIGNADO_INTEGRADOR', 'EM_TRANSITO_INTEGRADOR') AND ei.assigned_org_id IS NOT NULL)`);
  if (query.locationKind === 'MANAGER') clauses.push(Prisma.sql`(ei.current_consumer_account_id IS NULL AND ei.status IN ('ESTOQUE_GESTOR', 'EM_TRANSITO_GESTOR') AND ei.distributor_org_id IS NOT NULL)`);
  if (query.distributorId) clauses.push(Prisma.sql`(ei.distributor_org_id = ${query.distributorId}::uuid OR aorg.manager_id = ${query.distributorId}::uuid)`);
  if (query.integratorId) clauses.push(Prisma.sql`ei.assigned_org_id = ${query.integratorId}::uuid`);
  if (query.inventoryStatus) clauses.push(Prisma.sql`ei.status::text = ${query.inventoryStatus}`);
  if (query.search) {
    const like = `%${query.search}%`;
    clauses.push(Prisma.sql`(ei.serial_number ILIKE ${like} OR pr.code ILIKE ${like} OR ca.name ILIKE ${like} OR aorg.name ILIKE ${like} OR dorg.name ILIKE ${like})`);
  }
  return Prisma.join(clauses, ' AND ');
}

function buildActivationFilter(query: EquipmentMapQueryInput): Prisma.Sql {
  if (!query.activationStatus) return Prisma.sql`TRUE`;
  return Prisma.sql`effective_activation_status = ${query.activationStatus}`;
}

export async function queryMapEquipmentRows(
  tx: TenantTransaction,
  query: EquipmentMapQueryInput,
): Promise<{ readonly rows: readonly RawMapEquipmentRow[]; readonly truncated: boolean }> {
  const whereSql = buildWhereClause(query);
  const activationSql = buildActivationFilter(query);
  const sqlRows = await tx.$queryRaw<SqlMapRow[]>(Prisma.sql`
    WITH scoped_inventories AS (
      SELECT ei.id, ei.serial_number, ei.product_id, ei.status, ei.activation_status,
        ei.current_consumer_account_id, ei.assigned_org_id, ei.distributor_org_id,
        pr.code AS product_code, pr.name AS product_name, ca.name AS consumer_name, ca.cep AS consumer_cep,
        aorg.name AS integrator_name, aorg.cep AS integrator_cep, dorg.name AS distributor_name, dorg.cep AS distributor_cep
      FROM equipment_inventories ei
      JOIN products pr ON pr.id = ei.product_id
      LEFT JOIN consumer_accounts ca ON ca.id = ei.current_consumer_account_id
      LEFT JOIN organizations aorg ON aorg.id = ei.assigned_org_id
      LEFT JOIN organizations dorg ON dorg.id = ei.distributor_org_id
      WHERE ${whereSql}
    ),
    current_hw AS (
      SELECT DISTINCT ON (ci.serial_number)
        ci.id, ci.serial_number, ci.status, ci.activation_status,
        ci.latitude, ci.longitude, ci.accuracy_meters, ci.installation_point_id
      FROM contract_items ci
      WHERE ci.serial_number IS NOT NULL AND ci.deleted_at IS NULL AND ci.replaced_by_item_id IS NULL
        AND ci.serial_number IN (SELECT serial_number FROM scoped_inventories)
      ORDER BY ci.serial_number, (ci.status = 'LIGADO') DESC, COALESCE(ci.installed_at, ci.created_at) DESC
    ),
    child_agg AS (
      SELECT
        cs.parent_item_id AS hw_id, COUNT(*)::int AS svc_count,
        BOOL_OR(cs.activation_status = 'BLOQUEADO') AS has_blocked,
        BOOL_OR(cs.activation_status = 'ATIVO') AS has_active,
        BOOL_OR(cs.activation_status = 'AGUARDANDO_PAGAMENTO') AS has_awaiting_payment,
        BOOL_OR(cs.activation_status = 'AGUARDANDO_LOCALIZACAO') AS has_awaiting_location
      FROM contract_items cs
      WHERE cs.parent_item_id IS NOT NULL AND cs.deleted_at IS NULL AND cs.replaced_by_item_id IS NULL
        AND cs.parent_item_id IN (SELECT id FROM current_hw)
      GROUP BY cs.parent_item_id
    ),
    projected AS (
      SELECT
        ei.id, ei.serial_number, ei.product_code, ei.product_name,
        ei.status AS inventory_status,
        CASE
          WHEN ei.status <> 'INSTALADO' OR hw.id IS NULL THEN NULL
          WHEN COALESCE(cg.svc_count, 0) > 0 AND cg.has_blocked THEN 'BLOQUEADO'
          WHEN COALESCE(cg.svc_count, 0) > 0 AND cg.has_active THEN 'ATIVO'
          WHEN COALESCE(cg.svc_count, 0) > 0 AND cg.has_awaiting_payment THEN 'AGUARDANDO_PAGAMENTO'
          WHEN COALESCE(cg.svc_count, 0) > 0 AND cg.has_awaiting_location THEN 'AGUARDANDO_LOCALIZACAO'
          WHEN COALESCE(cg.svc_count, 0) > 0 THEN 'DESATIVADO'
          WHEN hw.status = 'DESLIGADO' AND COALESCE(ei.activation_status, hw.activation_status) = 'ATIVO' THEN 'DESATIVADO'
          ELSE COALESCE(ei.activation_status, hw.activation_status)::text
        END AS effective_activation_status,
        ei.current_consumer_account_id AS consumer_account_id, ei.consumer_name, ei.consumer_cep,
        ei.assigned_org_id, ei.integrator_name, ei.integrator_cep,
        ei.distributor_org_id, ei.distributor_name, ei.distributor_cep,
        il.id AS installation_location_id, il.name AS installation_location_name,
        hw.latitude AS contract_lat, hw.longitude AS contract_lng, hw.accuracy_meters AS contract_accuracy,
        il.latitude AS location_lat, il.longitude AS location_lng, il.accuracy_meters AS location_accuracy
      FROM scoped_inventories ei
      LEFT JOIN current_hw hw ON hw.serial_number = ei.serial_number
      LEFT JOIN child_agg cg ON cg.hw_id = hw.id
      LEFT JOIN installation_points ip ON ip.id = hw.installation_point_id
      LEFT JOIN installation_locations il ON il.id = ip.location_id AND il.deleted_at IS NULL
    )
    SELECT * FROM projected WHERE ${activationSql} LIMIT ${MAP_QUERY_LIMIT + 1}
  `);

  const truncated = sqlRows.length > MAP_QUERY_LIMIT;
  const rows = (truncated ? sqlRows.slice(0, MAP_QUERY_LIMIT) : sqlRows).map((row) => ({
    id: row.id, serialNumber: row.serial_number, productCode: row.product_code, productName: row.product_name,
    inventoryStatus: row.inventory_status, effectiveActivationStatus: row.effective_activation_status,
    consumerAccountId: row.consumer_account_id, consumerName: row.consumer_name, consumerCep: row.consumer_cep,
    assignedOrgId: row.assigned_org_id, integratorName: row.integrator_name, integratorCep: row.integrator_cep,
    distributorOrgId: row.distributor_org_id, distributorName: row.distributor_name, distributorCep: row.distributor_cep,
    installationLocationId: row.installation_location_id, installationLocationName: row.installation_location_name,
    contractLat: toNum(row.contract_lat), contractLng: toNum(row.contract_lng), contractAccuracy: row.contract_accuracy,
    locationLat: toNum(row.location_lat), locationLng: toNum(row.location_lng), locationAccuracy: row.location_accuracy,
  }));
  return { rows, truncated };
}

export async function queryMapFilterOrgs(
  tx: TenantTransaction,
): Promise<{ readonly distributors: readonly MapOrgOption[]; readonly integrators: readonly MapOrgOption[] }> {
  const orgs = await tx.organization.findMany({
    where: { deletedAt: null, kind: 'PARCEIRA' },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, isDistributor: true, managerId: true },
  });
  return {
    distributors: orgs.filter((org) => org.managerId === null || org.isDistributor).map(({ id, name, managerId }) => ({ id, name, managerId })),
    integrators: orgs.filter((org) => org.managerId !== null).map(({ id, name, managerId }) => ({ id, name, managerId })),
  };
}
