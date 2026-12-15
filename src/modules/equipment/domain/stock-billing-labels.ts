import type { StockComodatoSummary } from './stock-comodato-rules';
import type { StockComodatoState, StockLicenseState, StockSemanticTone } from './stock-tracking-stage-types';

type StockChipPresentation = {
  readonly label: string;
  readonly tone: StockSemanticTone;
};

export const STOCK_LICENSE_LABELS: Record<StockLicenseState, StockChipPresentation> = {
  NOT_APPLICABLE: { label: '—', tone: 'neutral' },
  NO_CHARGE: { label: 'Aguardando emissão do boleto', tone: 'pending' },
  BOLETO_GENERATED: { label: 'Boleto gerado (não enviado)', tone: 'pending' },
  AWAITING_PAYMENT: { label: 'Aguardando pagamento', tone: 'pending' },
  PAYMENT_REPORTED: { label: 'Pagamento informado', tone: 'info' },
  OVERDUE: { label: 'Licença atrasada', tone: 'danger' },
  UP_TO_DATE: { label: 'Em dia', tone: 'active' },
};

const COMODATO_TONE_MAP: Record<StockComodatoState, StockSemanticTone> = {
  NONE: 'neutral',
  RESERVED: 'pending',
  ACTIVE: 'info',
  OVERDUE: 'danger',
  PAID_OFF: 'active',
};

export function formatComodatoChip(summary: StockComodatoSummary): StockChipPresentation {
  const tone = COMODATO_TONE_MAP[summary.state];
  if (summary.state === 'NONE') return { label: 'Sem comodato', tone };
  if (summary.state === 'RESERVED') {
    const label = summary.reportedPendingCount > 0 ? 'Reservado — pagto informado' : 'Reservado — 1ª parc. pendente';
    return { label, tone };
  }
  if (summary.state === 'OVERDUE') {
    return { label: `Atrasado (${summary.paidCount}/${summary.totalCount})`, tone };
  }
  if (summary.state === 'PAID_OFF') {
    return { label: `Quitado (${summary.paidCount}/${summary.totalCount})`, tone };
  }
  return { label: `Ativo (${summary.paidCount}/${summary.totalCount})`, tone };
}
