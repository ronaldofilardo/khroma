'use client';

import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ActivationPriceSummary } from './ActivationPriceSummary';

/** Resumo de preço do vínculo Não Khroma: equipamento próprio, serviços e licença CRM. */
export function NonKhromaPriceSummary({
  selectedServices,
  crmAmount,
  hasEligibleUse,
  hasPricedService,
}: {
  readonly selectedServices: readonly ProductOptionDto[];
  readonly crmAmount: number | null;
  readonly hasEligibleUse: boolean;
  readonly hasPricedService: boolean;
}) {
  const servicesMonthly = selectedServices.reduce(
    (sum, service) => sum + (service.currentPrice ?? 0),
    0,
  );
  const monthlyEstimate =
    selectedServices.length === 0 ? null : servicesMonthly + (crmAmount ?? 0);

  return (
    <ActivationPriceSummary
      dueNow={0}
      monthly={monthlyEstimate}
      dueLabel="Sem cobrança agora (serviços nascem desligados)"
      monthlyLabel="Estimativa mensal ao ativar todos"
      rows={[
        {
          label: 'Equipamento próprio (Não Khroma)',
          amount: 0,
          detail: 'Sem comodato e sem cobrança de hardware.',
        },
        {
          label: `Serviços escolhidos (${selectedServices.length})`,
          amount: servicesMonthly,
          detail:
            selectedServices.length > 0
              ? selectedServices.map((service) => service.name).join(', ')
              : 'Selecione ao menos um serviço para ver o valor.',
        },
        {
          label: 'Licença básica CRM',
          amount: crmAmount ?? 0,
          detail: hasEligibleUse
            ? 'Já há uso ativo na conta; não será cobrada novamente.'
            : hasPricedService
              ? crmAmount === null
                ? 'Preço vigente indisponível no catálogo.'
                : `${formatMoney(crmAmount)}/mês aplicada ao ativar o 1º serviço.`
              : 'Só é aplicada quando houver um serviço ativo.',
        },
      ]}
      notice="Sem necessidade de aprovação do Gestor ou Suporte. Após vincular, ative as licenças desejadas na lista da conta."
    />
  );
}
