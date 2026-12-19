import { EQUIPMENT_STATUSES, type EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import {
  ACTIVATION_STATUSES,
  type ActivationStateValue,
  type StockLocationPrecision,
} from '@/modules/equipment/domain/stock-tracking-stage-types';

type BadgeMeta = {
  readonly label: string;
  readonly className: string;
};

const TONE_CLASS = {
  neutral: 'bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)] border-[var(--color-border-subtle)]',
  informative: 'bg-[var(--status-info-surface)] text-[var(--status-info-text)] border-[var(--status-info-border,var(--color-border-subtle))]',
  active: 'bg-[var(--status-active-surface)] text-[var(--status-active-text)] border-[var(--status-active-border,var(--color-border-subtle))]',
  pending: 'bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] border-[var(--status-pending-border,var(--color-border-subtle))]',
  danger: 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)] border-[var(--status-danger-border,var(--color-border-subtle))]',
} as const;

export const EQUIPMENT_STATUS_BADGES: Record<EquipmentStatus, BadgeMeta> = {
  EM_ESTOQUE: { label: 'Em estoque', className: TONE_CLASS.neutral },
  EM_TRANSITO_GESTOR: { label: 'Em trânsito (Gestor)', className: TONE_CLASS.informative },
  ESTOQUE_GESTOR: { label: 'Estoque do Gestor', className: TONE_CLASS.informative },
  EM_TRANSITO_INTEGRADOR: { label: 'Em trânsito (Integrador)', className: TONE_CLASS.informative },
  CONSIGNADO_INTEGRADOR: { label: 'Consignado ao Integrador', className: TONE_CLASS.pending },
  INSTALADO: { label: 'Instalado', className: TONE_CLASS.active },
  RMA_DEFEITO: { label: 'RMA / Defeito', className: TONE_CLASS.danger },
  BAIXADO: { label: 'Baixado', className: TONE_CLASS.neutral },
};

export const ACTIVATION_STATUS_BADGES: Record<ActivationStateValue, BadgeMeta> = {
  AGUARDANDO_PAGAMENTO: { label: 'Aguardando pagamento', className: TONE_CLASS.pending },
  AGUARDANDO_LOCALIZACAO: { label: 'Aguardando localização', className: TONE_CLASS.pending },
  ATIVO: { label: 'Ativo', className: TONE_CLASS.active },
  BLOQUEADO: { label: 'Bloqueado', className: TONE_CLASS.danger },
  DESATIVADO: { label: 'Desativado', className: TONE_CLASS.neutral },
};

export const NOT_APPLICABLE_BADGE: BadgeMeta = {
  label: 'Não aplicável',
  className: TONE_CLASS.neutral,
};

export const EQUIPMENT_STATUS_OPTIONS = EQUIPMENT_STATUSES.map((value) => ({
  value,
  label: EQUIPMENT_STATUS_BADGES[value].label,
}));

export const ACTIVATION_STATUS_OPTIONS = ACTIVATION_STATUSES.map((value) => ({
  value,
  label: ACTIVATION_STATUS_BADGES[value].label,
}));

export const LOCATION_PRECISION_OPTIONS: readonly { readonly value: StockLocationPrecision; readonly label: string }[] = [
  { value: 'GPS', label: 'Com GPS' },
  { value: 'CEP_ONLY', label: 'Apenas CEP' },
  { value: 'NONE', label: 'Sem localização' },
];
