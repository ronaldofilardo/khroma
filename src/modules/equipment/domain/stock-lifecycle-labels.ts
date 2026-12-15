import type { StockLifecycleStage, StockSemanticTone } from './stock-tracking-stage-types';

type StockStagePresentation = {
  readonly label: string;
  readonly shortLabel: string;
  readonly stepIndex: number;
  readonly tone: StockSemanticTone;
  readonly isAlert?: boolean;
};

export const STOCK_LIFECYCLE_LABELS: Record<StockLifecycleStage, StockStagePresentation> = {
  CENTRAL_STOCK: { label: 'Recebido (estoque central)', shortLabel: 'Central', stepIndex: 1, tone: 'neutral' },
  IN_TRANSIT_MANAGER: { label: 'Em trânsito p/ gestor', shortLabel: 'Trânsito Gestor', stepIndex: 2, tone: 'info' },
  WITH_MANAGER: { label: 'Com gestor', shortLabel: 'Gestor', stepIndex: 2, tone: 'info' },
  IN_TRANSIT_INTEGRATOR: { label: 'Em trânsito p/ integrador', shortLabel: 'Trânsito Integr.', stepIndex: 3, tone: 'info' },
  WITH_INTEGRATOR: { label: 'Com integrador (não instalado)', shortLabel: 'Integrador', stepIndex: 3, tone: 'info' },
  INSTALLED_AWAITING_LICENSE: { label: 'Instalado — aguardando licença', shortLabel: 'Aguard. Licença', stepIndex: 4, tone: 'pending' },
  ACTIVE_AT_CLIENT: { label: 'Ativo no cliente', shortLabel: 'Ativo', stepIndex: 5, tone: 'active' },
  BLOCKED_DELINQUENCY: { label: 'Bloqueado (inadimplência)', shortLabel: 'Bloqueado', stepIndex: 5, tone: 'danger', isAlert: true },
  DEACTIVATED: { label: 'Desativado', shortLabel: 'Desativado', stepIndex: 4, tone: 'neutral' },
  RMA: { label: 'Em RMA', shortLabel: 'RMA', stepIndex: 6, tone: 'danger', isAlert: true },
  WRITTEN_OFF: { label: 'Baixado', shortLabel: 'Baixado', stepIndex: 6, tone: 'neutral' },
  DATA_INCONSISTENCY: { label: 'Inconsistência (sem ativo)', shortLabel: 'Inconsistência', stepIndex: 4, tone: 'danger', isAlert: true },
};
