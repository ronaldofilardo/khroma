import { Prisma } from '@prisma/client';

export const TRACKING_BASE_CTE = Prisma.sql`
WITH current_hw AS (
  SELECT DISTINCT ON (ci.serial_number)
    ci.id, ci.serial_number, ci.status, ci.activation_status
  FROM contract_items ci
  WHERE ci.serial_number IS NOT NULL AND ci.deleted_at IS NULL AND ci.replaced_by_item_id IS NULL
  ORDER BY ci.serial_number, (ci.status = 'LIGADO') DESC, COALESCE(ci.installed_at, ci.created_at) DESC
),
child_agg AS (
  SELECT
    cs.parent_item_id AS hw_id,
    COUNT(*)::int AS svc_count,
    BOOL_OR(cs.activation_status = 'BLOQUEADO') AS has_blocked,
    BOOL_OR(cs.activation_status = 'ATIVO') AS has_active,
    BOOL_OR(cs.activation_status IN ('AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO')) AS has_pending
  FROM contract_items cs
  WHERE cs.parent_item_id IS NOT NULL AND cs.deleted_at IS NULL AND cs.replaced_by_item_id IS NULL
  GROUP BY cs.parent_item_id
),
primary_comodato AS (
  SELECT DISTINCT ON (cci.inventory_id)
    cci.inventory_id, cci.status AS link_status, cc.id AS charge_id, cc.installments_count
  FROM comodato_charge_inventories cci
  JOIN comodato_charges cc ON cc.id = cci.comodato_charge_id AND cc.deleted_at IS NULL
  WHERE cci.status IN ('ACTIVE', 'RESERVED')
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
license_agg AS (
  SELECT
    hw.serial_number,
    COUNT(DISTINCT ch.id)::int AS charge_count,
    BOOL_OR(ch.status = 'VENCIDA' OR (ch.status = 'EMITIDA' AND ch.paid_at IS NULL AND ch.due_date < NOW())) AS has_overdue,
    BOOL_OR(ch.status = 'EMITIDA' AND ch.integrator_reported_paid_at IS NOT NULL) AS has_reported,
    BOOL_OR(ch.status = 'EMITIDA' AND ch.boleto_sent_at IS NOT NULL) AS has_sent,
    BOOL_OR(ch.status = 'EMITIDA') AS has_open
  FROM current_hw hw
  LEFT JOIN contract_items cs ON cs.parent_item_id = hw.id AND cs.deleted_at IS NULL AND cs.replaced_by_item_id IS NULL
  LEFT JOIN charge_item_contract_items cici ON cici.contract_item_id = hw.id OR cici.contract_item_id = cs.id
  LEFT JOIN charge_items chi ON (chi.id = cici.charge_item_id OR chi.contract_item_id = hw.id OR chi.contract_item_id = cs.id) AND chi.deleted_at IS NULL
  LEFT JOIN charges ch ON ch.id = chi.charge_id AND ch.deleted_at IS NULL AND ch.status NOT IN ('CANCELADA', 'ESTORNADA')
  GROUP BY hw.serial_number
),
latest_req AS (
  SELECT DISTINCT ON (erf.inventory_id)
    erf.inventory_id,
    er.request_code
  FROM equipment_request_fulfillments erf
  JOIN equipment_requests er ON er.id = erf.request_id
  ORDER BY erf.inventory_id, erf.dispatched_at DESC
),
kit_child_count AS (
  SELECT parent_inventory_id AS parent_id, COUNT(*)::int AS child_count
  FROM equipment_inventories
  WHERE parent_inventory_id IS NOT NULL
  GROUP BY parent_inventory_id
),
projected AS (
  SELECT
    ei.id, ei.serial_number, ei.product_id, ei.distributor_org_id, ei.assigned_org_id, ei.created_at,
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
      WHEN COALESCE(ei.activation_status, hw.activation_status) = 'ATIVO' THEN 'ACTIVE_AT_CLIENT'
      WHEN COALESCE(ei.activation_status, hw.activation_status) IN ('AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO') THEN 'INSTALLED_AWAITING_LICENSE'
      WHEN COALESCE(ei.activation_status, hw.activation_status) = 'BLOQUEADO' THEN 'BLOCKED_DELINQUENCY'
      ELSE 'DEACTIVATED'
    END AS lifecycle_stage,
    COALESCE(cm.comodato_state, 'NONE') AS comodato_state,
    CASE
      WHEN ei.status <> 'INSTALADO' THEN 'NOT_APPLICABLE'
      WHEN COALESCE(la.charge_count, 0) = 0 THEN 'NO_CHARGE'
      WHEN la.has_overdue THEN 'OVERDUE'
      WHEN la.has_reported THEN 'PAYMENT_REPORTED'
      WHEN la.has_sent THEN 'AWAITING_PAYMENT'
      WHEN la.has_open THEN 'BOLETO_GENERATED'
      ELSE 'UP_TO_DATE'
    END AS license_state
  FROM equipment_inventories ei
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
  LEFT JOIN license_agg la ON la.serial_number = ei.serial_number
)`;
