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
    ? pricing.hasPotentialUse
      ? 'Será aplicada ao ativar um item com preço vigente.'
      : 'Será aplicada quando houver um item ativo e aprovado.'
    : hasEligibleUse
      ? 'A conta já possui uso ativo; não será cobrada novamente.'
      : pricing.crmLicenseAmount === null
        ? 'Preço vigente indisponível no catálogo.'
        : 'Incluída nesta ativação.';
  const chargeNotice =
    pricing.total === null || pricing.monthlyTotal === null
      ? 'Não foi possível calcular a recorrência: a licença básica do CRM não tem preço vigente.'
      : !pricing.hasChargeableUse
    ? pricing.hasPotentialUse
      ? 'Há equipamento selecionado sem ativação. O valor mensal ao ativar aparece ao lado.'
      : 'Nenhum item faturável selecionado. A cobrança começa quando houver um item ativo, aprovado e com preço vigente.'
      : 'A primeira cobrança considera o valor integral. Depois, a recorrência é mensal.';
  const priceNotice = [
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
      dueLabel="Valor estimado na ativação"
      monthlyLabel="Recorrência após ativar"
      rows={[
        {
          label: `Equipamentos (${pricing.potentialEquipmentCount} selecionados)`,
          amount: pricing.equipmentAmount,
          detail: `${pricing.chargeableEquipmentCount} ativado(s) agora; os demais entram na recorrência ao ativar.`,
        },
        {
          label: `Serviços (${pricing.chargeableServiceCount})`,
          amount: pricing.serviceAmount,
          detail: 'Cada serviço é contabilizado uma única vez no combo.',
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
