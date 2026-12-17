import { STOCK_LICENSE_LABELS } from '@/modules/equipment/domain/stock-billing-labels';
import { STOCK_KIT_ROLE_LABELS } from '@/modules/equipment/domain/stock-kit-role-rules';
import { STOCK_LIFECYCLE_LABELS } from '@/modules/equipment/domain/stock-lifecycle-labels';
import {
  STOCK_COMODATO_STATES,
  STOCK_KIT_ROLES,
  STOCK_LICENSE_STATES,
  STOCK_LIFECYCLE_STAGES,
  type StockLifecycleStage,
} from '@/modules/equipment/domain/stock-tracking-stage-types';
import type { StockTrackingScope } from '@/modules/equipment/server/stock-tracking-types';

const toStageOption = (st: StockLifecycleStage) => ({ value: st, label: STOCK_LIFECYCLE_LABELS[st].label });

export const COMODATO_FILTER_OPTIONS = STOCK_COMODATO_STATES.map((st) => ({
  value: st,
  label: { NONE: 'Sem comodato', RESERVED: 'Reservado', ACTIVE: 'Ativo', OVERDUE: 'Atrasado', PAID_OFF: 'Quitado' }[st],
}));

export const KIT_ROLE_FILTER_OPTIONS = STOCK_KIT_ROLES.map((role) => ({
  value: role,
  label: STOCK_KIT_ROLE_LABELS[role].label,
}));

export const LICENSE_FILTER_OPTIONS = STOCK_LICENSE_STATES.filter((st) => st !== 'NOT_APPLICABLE').map((st) => ({
  value: st,
  label: STOCK_LICENSE_LABELS[st].label,
}));

const STAGE_OPTIONS_BY_SCOPE: Record<StockTrackingScope, readonly { readonly value: string; readonly label: string }[]> = {
  GLOBAL: STOCK_LIFECYCLE_STAGES.map(toStageOption),
  DISTRIBUTOR: ([
    'IN_TRANSIT_MANAGER', 'WITH_MANAGER', 'IN_TRANSIT_INTEGRATOR', 'WITH_INTEGRATOR',
    'ACTIVE_AT_CLIENT', 'INSTALLED_AWAITING_LICENSE', 'BLOCKED_DELINQUENCY', 'DEACTIVATED', 'RMA', 'WRITTEN_OFF',
  ] as const).map(toStageOption),
  INTEGRATOR: ([
    'IN_TRANSIT_INTEGRATOR', 'WITH_INTEGRATOR', 'ACTIVE_AT_CLIENT',
    'INSTALLED_AWAITING_LICENSE', 'BLOCKED_DELINQUENCY', 'DEACTIVATED', 'RMA', 'WRITTEN_OFF',
  ] as const).map(toStageOption),
};

const SEARCH_PLACEHOLDER_BY_SCOPE: Record<StockTrackingScope, string> = {
  GLOBAL: 'Buscar por S/N, kit, pedido, lote, NF, fornecedor ou cliente...',
  DISTRIBUTOR: 'Buscar por S/N, kit, pedido, lote, NF, integrador ou cliente...',
  INTEGRATOR: 'Buscar por S/N, S/N do kit, pedido, lote, NF ou cliente...',
};

export const getStageOptionsForScope = (scope: StockTrackingScope) => STAGE_OPTIONS_BY_SCOPE[scope];
export const getSearchPlaceholderForScope = (scope: StockTrackingScope) => SEARCH_PLACEHOLDER_BY_SCOPE[scope];
