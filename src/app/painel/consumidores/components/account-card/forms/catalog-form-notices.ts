/** Avisos textuais da estimativa: linha da licença CRM e condição de cobrança. */

export function computeCrmLineDetail(
  hasEligibleUse: boolean,
  hasNewEligibleUse: boolean,
  crmLicenseAmount: number | null,
): string {
  if (hasEligibleUse) return 'A conta já possui uso ativo; não será cobrada novamente.';
  if (!hasNewEligibleUse) return 'Será aplicada ao ativar o primeiro item faturável.';
  if (crmLicenseAmount === null) return 'Preço vigente indisponível no catálogo.';
  return 'Incluída na primeira ativação elegível.';
}

export function computePriceNotice(
  hasSelectedProduct: boolean,
  canActivateSelectedProduct: boolean,
  totalMonthlyEstimate: number | null,
  activateNow: boolean,
): string {
  if (!hasSelectedProduct) return 'Selecione um produto para calcular o valor da ativação.';
  if (!canActivateSelectedProduct) {
    return 'Sem preço vigente: este item não pode ser ativado e não entra na cobrança.';
  }
  if (totalMonthlyEstimate === null) {
    return 'Não foi possível calcular: a licença básica do CRM não tem preço vigente.';
  }
  if (!activateNow) return 'A ativação foi adiada. Nenhum valor será cobrado agora.';
  return 'A primeira cobrança considera o valor integral. Depois, a recorrência é mensal.';
}
