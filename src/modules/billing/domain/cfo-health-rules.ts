export type CfoSemaphoreLevel = 'ok' | 'atencao' | 'critico';

export type CfoAlertEntry = {
  readonly id: string;
  readonly level: CfoSemaphoreLevel;
  readonly title: string;
  readonly detail: string;
};

export type CfoHealthInput = {
  readonly overdueOver30Amount: number;
  readonly totalOpenReceivable: number;
  readonly heldDisputeAmount: number;
  readonly openDisputeCount: number;
  readonly urgentWithdrawalCount: number;
};

export function classifyDelinquencyLevel(overdueOver30Amount: number, totalOpenReceivable: number): CfoSemaphoreLevel {
  if (totalOpenReceivable <= 0 || overdueOver30Amount <= 0) return 'ok';
  const ratio = (overdueOver30Amount / totalOpenReceivable) * 100;
  if (ratio > 6) return 'critico';
  if (ratio >= 3) return 'atencao';
  return 'ok';
}

export function buildCfoAlerts(input: CfoHealthInput): readonly CfoAlertEntry[] {
  const alerts: CfoAlertEntry[] = [];
  const delinquencyLevel = classifyDelinquencyLevel(input.overdueOver30Amount, input.totalOpenReceivable);
  if (delinquencyLevel !== 'ok') {
    alerts.push({
      id: 'delinquency-30d',
      level: delinquencyLevel,
      title: 'Atraso acima de 30 dias',
      detail: 'Priorize cobrança para evitar retirada de equipamento.',
    });
  }
  if (input.openDisputeCount > 0 || input.heldDisputeAmount > 0) {
    alerts.push({
      id: 'disputes-held',
      level: 'atencao',
      title: `${input.openDisputeCount} contestação(ões) com valor retido`,
      detail: 'Valores retidos reduzem o caixa imediato até a resolução.',
    });
  }
  if (input.urgentWithdrawalCount > 0) {
    alerts.push({
      id: 'withdrawals-deadline',
      level: 'critico',
      title: `${input.urgentWithdrawalCount} retirada(s) próxima(s) do prazo de 30 dias`,
      detail: 'Defina devolução, reinstalação ou aplicação da multa de 20%.',
    });
  }
  return alerts;
}
