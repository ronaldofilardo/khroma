import type { AssetStatus } from '@/modules/contracts/domain/contracts-rules';

/** Calcula o próximo status alvo no momento em que o usuário abre o modal. */
export function resolveNextAssetStatus(currentStatus: AssetStatus): AssetStatus {
  return currentStatus === 'DESLIGADO' ? 'LIGADO' : 'DESLIGADO';
}

/** Indica se o alvo congelado do modal representa ativação de licença. */
export function isEnablingTarget(targetStatus: AssetStatus): boolean {
  return targetStatus === 'LIGADO';
}

/** Impede reenvio enquanto a action está em curso ou após confirmação bem-sucedida. */
export function isConfirmSubmitDisabled(pending: boolean, succeeded: boolean): boolean {
  return pending || succeeded;
}

/** Rótulo do botão de confirmação conforme estado da submissão e alvo congelado. */
export function resolveConfirmButtonLabel(
  targetStatus: AssetStatus,
  pending: boolean,
  succeeded: boolean,
): string {
  if (pending) return 'Processando…';
  if (succeeded) return 'Concluído';
  return targetStatus === 'LIGADO' ? 'Solicitar Boleto da 1ª Licença' : 'Confirmar Cancelamento Imediato';
}
