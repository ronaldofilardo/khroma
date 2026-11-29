'use client';

import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { ActivationPriceSummary } from './ActivationPriceSummary';

/** Resumo de preço do pedido Não Khroma: terceiros, serviço e licença CRM. */
export function NonKhromaPriceSummary({
  selectedService,
  crmAmount,
  hasEligibleUse,
  hasPricedService,
}: {
  readonly selectedService: ProductOptionDto | undefined;
  readonly crmAmount: number | null;
  readonly hasEligibleUse: boolean;
  readonly hasPricedService: boolean;
}) {
  return (
    <ActivationPriceSummary
      dueNow={0}
      monthly={null}
      dueLabel="Sem cobrança enquanto aguarda homologação"
      monthlyLabel="Valor após aprovação"
      rows={[
        {
          label: 'Equipamento de terceiros',
          amount: null,
          detail: 'O preço será definido pelo Suporte na homologação.',
        },
        {
          label: 'Serviço escolhido',
          amount: 0,
          detail: selectedService?.name ?? 'Selecione um serviço para ver o preço.',
        },
        {
          label: 'Licença básica CRM',
          amount: 0,
          detail: hasEligibleUse
            ? 'Já há uso ativo na conta; não será cobrada novamente.'
            : hasPricedService
              ? crmAmount === null
                ? 'Preço vigente indisponível no catálogo.'
                : `${formatMoney(crmAmount)}/mês após aprovação e ativação.`
              : 'Só será aplicada quando houver um item ativo e aprovado.',
        },
      ]}
      notice="O total final depende do preço definido pelo Suporte. Nenhum item desta solicitação será faturado antes da aprovação e ativação."
    />
  );
}
