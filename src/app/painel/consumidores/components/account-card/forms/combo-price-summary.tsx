'use client';

import { ActivationPriceSummary } from './ActivationPriceSummary';
import type { calculateComboPriceBreakdown } from './combo-pricing';

/** Resumo de preço do combo: equipamentos, serviços e licença básica CRM. */
export function ComboPriceSummary({
  pricing,
  hasEligibleUse,
}: {
  readonly pricing: ReturnType<typeof calculateComboPriceBreakdown>;
  readonly hasEligibleUse: boolean;
}) {
  const crmLineDetail = !pricing.hasChargeableUse
    ? 'Será aplicada quando houver um item com preço vigente.'
    : hasEligibleUse
      ? 'A conta já possui uso ativo; não será cobrada novamente.'
      : pricing.crmLicenseAmount === null
        ? 'Preço vigente indisponível no catálogo.'
        : 'Incluída nesta ativação.';
  const chargeNotice =
    pricing.total === null
      ? 'Não foi possível calcular a recorrência: a licença básica do CRM não tem preço vigente.'
      : !pricing.hasChargeableUse
        ? 'Nenhum item faturável selecionado. A cobrança começa após ativar um item com preço vigente.'
        : 'A primeira cobrança considera o valor integral. Depois, a recorrência é mensal.';
  const priceNotice = [
    pricing.pendingShipmentCount > 0
      ? `${pricing.pendingShipmentCount} equipamento(s) aguardando remessa gerarão pedido automático e só poderão ser ativados após o recebimento.`
      : null,
    pricing.pendingApprovalCount > 0
      ? 'Equipamentos de terceiros aguardam homologação e não entram neste valor.'
      : null,
    chargeNotice,
    'Itens sem preço vigente ficam fora do total.',
  ]
    .filter((notice): notice is string => notice !== null)
    .join(' ');

  return (
    <ActivationPriceSummary
      sticky
      dueNow={pricing.total}
      monthly={pricing.monthlyTotal}
      dueLabel="Valor estimado da 1ª licença"
      monthlyLabel="Recorrência após ativar"
      rows={[
        {
          label: `Equipamentos (${pricing.potentialEquipmentCount} selecionados)`,
          amount: pricing.equipmentAmount,
          detail: 'Entram na 1ª licença, liberada após a confirmação do pagamento.',
        },
        {
          label: `Serviços (${pricing.chargeableServiceCount})`,
          amount: pricing.serviceAmount,
          detail: 'Cada serviço é contabilizado uma única vez na personalização.',
        },
        {
          label: 'Licença básica CRM',
          amount: pricing.crmLicenseAmount,
          detail: crmLineDetail,
        },
      ]}
      notice={priceNotice}
    />
  );
}
