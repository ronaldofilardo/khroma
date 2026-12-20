const AUDIT_ACTION_LABELS: Record<string, string> = {
  CREATE_EQUIPMENT_COMBO: 'Criação de Kit',
  CREATE_EQUIPMENT_KIT: 'Criação de Kit',
  REPLACE_COMBO_EQUIPMENT: 'Substituição em Kit',
  REPLACE_KIT_EQUIPMENT: 'Substituição em Kit',
  ACCEPT_LEGAL_DOCUMENTS: 'Aceite de Termos/Contratos',
  READ_CONSUMER_SENSITIVE_DATA: 'Leitura de Dados Sensíveis',
  MANUAL_SYNC_ACCESS_STATE: 'Verificação Manual de Vencimentos e Bloqueios',
};

const AUDIT_ENTITY_TYPE_LABELS: Record<string, string> = {
  EquipmentCombo: 'Kit de Equipamentos',
  EquipmentKit: 'Kit de Equipamentos',
  LegalDocumentVersion: 'Documento Jurídico',
  ConsumerAccount: 'Conta de Cliente',
  AccessState: 'Estado de Acesso',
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
