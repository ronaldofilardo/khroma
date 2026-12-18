import type { ComposerPreviewData } from './composer-preview';
import type { calculateKitPriceBreakdown } from './kit-pricing';
import { formatSuccinctNames } from './succinct-summary-list';

/** Constrói o resumo de valores e a base de margem do Kit para o painel superior. */
export function buildKitPreview(
  pricing: ReturnType<typeof calculateKitPriceBreakdown>,
  hasEligibleUse: boolean,
  disabled: boolean,
): ComposerPreviewData {
  const crmLineDetail = !pricing.hasChargeableUse
    ? 'Será aplicada quando houver um item com preço vigente.'
    : hasEligibleUse
      ? 'A conta já possui uso ativo; não será cobrada novamente.'
      : pricing.crmLicenseAmount === null
        ? 'Preço vigente indisponível no catálogo.'
        : 'Incluída nesta ativação.';
  const chargeNotice =
    pricing.total === null
      ? 'Não foi possível calcular: a licença básica do CRM não tem preço vigente.'
      : !pricing.hasChargeableUse
        ? 'Nenhum item faturável selecionado. A cobrança começa após ativar um item com preço vigente.'
        : 'A primeira cobrança considera o valor integral. Depois, a recorrência é mensal.';
  const notice = [
    pricing.pendingShipmentCount > 0
      ? `${pricing.pendingShipmentCount} equipamento(s) aguardam solicitação de remessa ao Gestor/Suporte e só poderão ser ativados após o recebimento.`
      : null,
    pricing.pendingApprovalCount > 0
      ? 'Equipamentos Não Khroma são apenas registrados e não geram cobrança de hardware.'
      : null,
    chargeNotice,
    'Itens sem preço vigente ficam fora do total.',
  ]
    .filter((entry): entry is string => entry !== null)
    .join(' ');

  const equipmentDetail = formatSuccinctNames(pricing.equipmentNames ?? []) || 'Nenhum equipamento selecionado.';
  const serviceDetail = formatSuccinctNames(pricing.serviceNames ?? []) || 'Nenhum serviço selecionado.';

  return {
    dueNow: pricing.total,
    dueLabel: 'Custo Khroma estimado (1ª licença)',
    rows: [
      {
        label: `Equipamentos (${pricing.potentialEquipmentCount})`,
        amount: pricing.equipmentAmount,
        detail: equipmentDetail,
      },
      {
        label: `Serviços (${pricing.chargeableServiceCount})`,
        amount: pricing.serviceAmount,
        detail: serviceDetail,
      },
      {
        label: 'Licença básica CRM',
        amount: pricing.crmLicenseAmount,
        detail: crmLineDetail,
      },
    ],
    notice,
    equipmentAmount: pricing.equipmentAmount,
    servicesAmount: pricing.serviceAmount,
    crmAmount: pricing.crmLicenseAmount ?? 0,
    showIncludeProducts: true,
    disabled,
  };
}
