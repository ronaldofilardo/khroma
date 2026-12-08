const AUDIT_ACTION_LABELS: Record<string, string> = {
  CREATE_EQUIPMENT_COMBO: 'Criação de Kit',
  CREATE_EQUIPMENT_KIT: 'Criação de Kit',
  REPLACE_COMBO_EQUIPMENT: 'Substituição em Kit',
  REPLACE_KIT_EQUIPMENT: 'Substituição em Kit',
};

const AUDIT_ENTITY_TYPE_LABELS: Record<string, string> = {
  EquipmentCombo: 'Kit de Equipamentos',
  EquipmentKit: 'Kit de Equipamentos',
};

/**
 * Formata a ação bruta da trilha de auditoria para rótulo legível na interface.
 */
export function formatAuditAction(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

/**
 * Formata o tipo de entidade bruto da trilha de auditoria para rótulo legível na interface.
 */
export function formatAuditEntityType(entityType: string): string {
  return AUDIT_ENTITY_TYPE_LABELS[entityType] ?? entityType;
}
