import type { AccountDto } from './dto';

/** Espelha na UI a trava comercial do servidor (solicitação de equipamento, boleto ou licença ligada). */
export function hasAccountUiCommitment(account: AccountDto): boolean {
  if (account.activationChargeId !== null || account.activationGroups.length > 0) {
    return true;
  }
  return account.items.some(
    (asset) =>
      !asset.isSystemManaged &&
      asset.replacedByItemId === null &&
      (asset.openRequest != null || asset.status === 'LIGADO' || asset.activationStatus !== 'DESATIVADO'),
  );
}
