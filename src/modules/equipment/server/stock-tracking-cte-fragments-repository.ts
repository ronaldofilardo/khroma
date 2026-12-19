import { Prisma } from '@prisma/client';

export const TRACKING_SUB_CTES = Prisma.sql`
WITH current_hw AS (
  SELECT DISTINCT ON (ci.serial_number)
    ci.id, ci.serial_number, ci.status, ci.activation_status, ci.latitude, ci.longitude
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
    BOOL_OR(cs.activation_status = 'AGUARDANDO_PAGAMENTO') AS has_awaiting_payment,
    BOOL_OR(cs.activation_status = 'AGUARDANDO_LOCALIZACAO') AS has_awaiting_location,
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
)`;
