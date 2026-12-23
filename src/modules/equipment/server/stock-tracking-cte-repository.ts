import { Prisma } from '@prisma/client';
import type { StockTrackingQueryInput } from '../stock-tracking-schemas';
import { buildTrackingSubCtes } from './stock-tracking-cte-fragments-repository';
import type { TrackingScopeFilter } from './stock-tracking-types';

const LICENSE_STATE_SQL = Prisma.sql`CASE
      WHEN ei.status <> 'INSTALADO' THEN 'NOT_APPLICABLE'
      WHEN COALESCE(la.charge_count, 0) = 0 THEN 'NO_CHARGE'
      WHEN la.has_overdue THEN 'OVERDUE'
      WHEN la.has_reported THEN 'PAYMENT_REPORTED'
      WHEN la.has_sent THEN 'AWAITING_PAYMENT'
      WHEN la.has_open THEN 'BOLETO_GENERATED'
      ELSE 'UP_TO_DATE'
    END AS license_state`;

export function buildTrackingBaseCte(
  scopeFilter?: TrackingScopeFilter,
  query?: StockTrackingQueryInput,
  includeLicenseAgg = true,
): Prisma.Sql {
  const subCtes = buildTrackingSubCtes(scopeFilter, query, includeLicenseAgg);
  const licenseSelectSql = includeLicenseAgg ? LICENSE_STATE_SQL : Prisma.sql`'NOT_APPLICABLE'::text AS license_state`;
  const licenseJoinSql = includeLicenseAgg ? Prisma.sql`LEFT JOIN license_agg la ON la.serial_number = ei.serial_number` : Prisma.empty;
  return Prisma.sql`
${subCtes},
projected AS (
  SELECT
    ei.id, ei.serial_number, ei.product_id, ei.distributor_org_id, ei.assigned_org_id, ei.created_at,
    ei.status AS inventory_status,
    ei.parent_inventory_id,
    pei.serial_number AS parent_serial_number,
    COALESCE(kcc.child_count, 0) AS bundle_component_count,
    CASE
      WHEN ei.parent_inventory_id IS NOT NULL THEN 'KIT_COMPONENT'
      WHEN COALESCE(kcc.child_count, 0) > 0 THEN 'KIT_PARENT'
      ELSE 'STANDALONE'
    END AS kit_role,
    lr.request_code AS latest_request_code,
    eb.code AS batch_code, eb.supplier_invoice_number, rc.name AS supplier_name,
    pr.code AS product_code, pr.name AS product_name,
    dorg.name AS dist_name, aorg.name AS int_name, ca.name AS consumer_name,
    CASE
      WHEN ei.status = 'RMA_DEFEITO' THEN 'RMA'
      WHEN ei.status = 'BAIXADO' THEN 'WRITTEN_OFF'
      WHEN ei.status = 'EM_ESTOQUE' THEN 'CENTRAL_STOCK'
      WHEN ei.status = 'EM_TRANSITO_GESTOR' THEN 'IN_TRANSIT_MANAGER'
      WHEN ei.status = 'ESTOQUE_GESTOR' THEN 'WITH_MANAGER'
      WHEN ei.status = 'EM_TRANSITO_INTEGRADOR' THEN 'IN_TRANSIT_INTEGRATOR'
      WHEN ei.status = 'CONSIGNADO_INTEGRADOR' THEN 'WITH_INTEGRATOR'
      WHEN hw.id IS NULL THEN 'DATA_INCONSISTENCY'
      WHEN COALESCE(cg.svc_count, 0) > 0 AND cg.has_blocked THEN 'BLOCKED_DELINQUENCY'
      WHEN COALESCE(cg.svc_count, 0) > 0 AND cg.has_active THEN 'ACTIVE_AT_CLIENT'
      WHEN COALESCE(cg.svc_count, 0) > 0 AND cg.has_pending THEN 'INSTALLED_AWAITING_LICENSE'
      WHEN COALESCE(cg.svc_count, 0) > 0 THEN 'DEACTIVATED'
      WHEN hw.status = 'DESLIGADO' AND COALESCE(ei.activation_status, hw.activation_status) = 'ATIVO' THEN 'DEACTIVATED'
      WHEN COALESCE(ei.activation_status, hw.activation_status) = 'ATIVO' THEN 'ACTIVE_AT_CLIENT'
      WHEN COALESCE(ei.activation_status, hw.activation_status) IN ('AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO') THEN 'INSTALLED_AWAITING_LICENSE'
      WHEN COALESCE(ei.activation_status, hw.activation_status) = 'BLOQUEADO' THEN 'BLOCKED_DELINQUENCY'
      ELSE 'DEACTIVATED'
    END AS lifecycle_stage,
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
    CASE
      WHEN hw.latitude IS NOT NULL AND hw.longitude IS NOT NULL THEN 'GPS'
      WHEN NULLIF(TRIM(ca.cep), '') IS NOT NULL THEN 'CEP_ONLY'
      ELSE 'NONE'
    END AS location_precision,
    COALESCE(cm.comodato_state, 'NONE') AS comodato_state,
    ${licenseSelectSql}
  FROM scoped_inventories ei
  JOIN products pr ON pr.id = ei.product_id
  LEFT JOIN equipment_inventories pei ON pei.id = ei.parent_inventory_id
  LEFT JOIN kit_child_count kcc ON kcc.parent_id = ei.id
  LEFT JOIN latest_req lr ON lr.inventory_id = ei.id
  LEFT JOIN equipment_batches eb ON eb.id = ei.batch_id
  LEFT JOIN responsible_companies rc ON rc.id = eb.supplier_id
  LEFT JOIN organizations dorg ON dorg.id = ei.distributor_org_id
  LEFT JOIN organizations aorg ON aorg.id = ei.assigned_org_id
  LEFT JOIN consumer_accounts ca ON ca.id = ei.current_consumer_account_id
  LEFT JOIN current_hw hw ON hw.serial_number = ei.serial_number
  LEFT JOIN child_agg cg ON cg.hw_id = hw.id
  LEFT JOIN comodato_agg cm ON cm.inventory_id = ei.id
  ${licenseJoinSql}
)`;
}
