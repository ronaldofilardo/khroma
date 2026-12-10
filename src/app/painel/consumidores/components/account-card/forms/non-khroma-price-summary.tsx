import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import type { ComposerPreviewData } from './composer-preview';

/** Monta o resumo e a base de margem do vínculo Não Khroma para o painel superior. */
export function buildNonKhromaPreview(
  selectedServices: readonly ProductOptionDto[],
  crmAmount: number | null,
  hasEligibleUse: boolean,
  hasPricedService: boolean,
  disabled: boolean,
): ComposerPreviewData {
  const servicesMonthly = selectedServices.reduce((sum, service) => sum + (service.currentPrice ?? 0), 0);
  const monthlyEstimate = selectedServices.length === 0 ? 0 : servicesMonthly + (crmAmount ?? 0);

  return {
    dueNow: monthlyEstimate,
    dueLabel: 'Estimativa mensal ao ativar todos (nascem desligados)',
    rows: [
      { label: 'Equipamento próprio (Não Khroma)', amount: 0, detail: 'Sem comodato e sem cobrança de hardware.' },
      {
        label: `Serviços escolhidos (${selectedServices.length})`,
        amount: servicesMonthly,
        detail: selectedServices.length > 0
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
    ],
    notice: 'Sem necessidade de aprovação do Gestor ou Suporte. Após vincular, ative as licenças desejadas na lista da conta.',
    equipmentAmount: 0,
    servicesAmount: servicesMonthly,
    crmAmount: crmAmount ?? 0,
    showIncludeProducts: false,
    disabled,
  };
}
