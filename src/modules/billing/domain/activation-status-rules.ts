import { ConflictError } from '@/server/errors';

export type ActivationStatus =
  | 'AGUARDANDO_PAGAMENTO'
  | 'AGUARDANDO_LOCALIZACAO'
  | 'ATIVO'
  | 'BLOQUEADO'
  | 'DESATIVADO';

const VALID_TRANSITIONS: Record<ActivationStatus, readonly ActivationStatus[]> = {
  AGUARDANDO_PAGAMENTO: ['ATIVO', 'AGUARDANDO_LOCALIZACAO', 'DESATIVADO'],
  AGUARDANDO_LOCALIZACAO: ['ATIVO', 'DESATIVADO'],
  // Religar a licença (P6): o item volta a aguardar a confirmação de pagamento.
  ATIVO: ['BLOQUEADO', 'DESATIVADO', 'AGUARDANDO_PAGAMENTO'],
  BLOQUEADO: ['ATIVO', 'DESATIVADO'],
  DESATIVADO: ['AGUARDANDO_PAGAMENTO'],
};

export function canTransitionActivationStatus(
  from: ActivationStatus,
  to: ActivationStatus,
): boolean {
  return VALID_TRANSITIONS[from].includes(to);
}

export function assertCanActivate(status: ActivationStatus): void {
  if (status !== 'AGUARDANDO_PAGAMENTO' && status !== 'AGUARDANDO_LOCALIZACAO') {
    throw new ConflictError(
      `Não é possível ativar item com status atual '${status}'. Deve estar AGUARDANDO_PAGAMENTO ou AGUARDANDO_LOCALIZACAO.`,
    );
  }
}

/** Aplica a matriz ao ligar/desligar a licença (P6); mesmo estado é no-op. */
export function assertCanTransitionActivation(from: ActivationStatus, to: ActivationStatus): void {
  if (from !== to && !canTransitionActivationStatus(from, to)) {
    throw new ConflictError(`Transição de ativação inválida: ${from} → ${to}.`);
  }
}

export function assertServiceIsActive(status: ActivationStatus): void {
  if (status !== 'ATIVO') {
    throw new ConflictError('Ativação pendente: 1ª cobrança não confirmada.');
  }
}

export function isActivationPending(status: ActivationStatus): boolean {
  return status === 'AGUARDANDO_PAGAMENTO' || status === 'AGUARDANDO_LOCALIZACAO';
}
