import { addDays } from './billing-date-utils';
import { RESCISSION_RETURN_WINDOW_DAYS } from './comodato-rescission-rules';

export type WithdrawalStatus =
  | 'AGUARDANDO_DESTINO'
  | 'DEVOLVIDO'
  | 'REINSTALADO'
  | 'MULTA_APLICADA';

export type WithdrawalAction = 'RETURN' | 'REINSTALL' | 'PENALTY';

export function computeReturnDeadline(withdrawnAt: Date): Date {
  return addDays(withdrawnAt, RESCISSION_RETURN_WINDOW_DAYS);
}

export function isWithdrawalOverdue(returnDeadlineAt: Date, now: Date): boolean {
  return now.getTime() > returnDeadlineAt.getTime();
}

/** Valida transição da janela de retirada: devolver continua permitido após multa. */
export function getWithdrawalTransitionError(
  currentStatus: WithdrawalStatus,
  action: WithdrawalAction,
): string | null {
  if (action === 'RETURN') {
    if (currentStatus === 'AGUARDANDO_DESTINO' || currentStatus === 'MULTA_APLICADA') {
      return null;
    }
    return `Retirada já encerrada em status ${currentStatus}.`;
  }
  if (currentStatus !== 'AGUARDANDO_DESTINO') {
    return `Ação ${action} indisponível para retirada em status ${currentStatus}.`;
  }
  return null;
}
