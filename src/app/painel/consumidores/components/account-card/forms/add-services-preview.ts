import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import type { ComposerPreviewData } from './composer-preview';

/** Monta o resumo e a base de margem da aba Serviços, incluindo Licença básica CRM quando aplicável. */
export function buildAddServicesPreview(input: {
  readonly totalNewLicenses: number;
  readonly totalMonthly: number;
  readonly selectedParentsCount: number;
  readonly hasPricedService: boolean;
  readonly hasPartialDuplicates: boolean;
  readonly hasEligibleUse: boolean;
  readonly crmLicensePrice: number | null;
  readonly disabled: boolean;
}): ComposerPreviewData {
  const needsCrm = !input.hasEligibleUse && input.hasPricedService && input.totalNewLicenses > 0;
  const crmAmount = needsCrm ? input.crmLicensePrice : 0;
  const dueNow = crmAmount === null ? null : Number((input.totalMonthly + crmAmount).toFixed(2));
  const crmDetail = input.hasEligibleUse
    ? 'Já há uso ativo na conta; não será cobrada novamente.'
    : needsCrm
      ? crmAmount === null
        ? 'Preço vigente indisponível no catálogo.'
        : `${formatMoney(crmAmount)}/mês aplicada ao ativar o 1º serviço.`
      : 'Só é aplicada quando houver um serviço com preço vigente.';

  return {
    dueNow,
    dueLabel: 'Valor estimado dos serviços',
    rows: [
      {
        label: `Serviços (${input.totalNewLicenses} licença(s))`,
        amount: input.totalMonthly,
        detail: input.selectedParentsCount > 0
          ? `Vinculados a ${input.selectedParentsCount} equipamento(s) selecionado(s).`
          : 'Modo avulso (sem equipamento pai).',
      },
      { label: 'Equipamentos', amount: 0, detail: 'Nenhum novo equipamento incluído nesta aba.' },
      { label: 'Licença básica CRM', amount: crmAmount, detail: crmDetail },
    ],
    notice: input.hasPartialDuplicates
      ? 'Vínculos duplicados serão ignorados automaticamente. Os serviços nascem DESLIGADOS.'
      : 'Os serviços nascem DESLIGADOS e entram na cobrança quando forem ativados.',
    equipmentAmount: 0,
    servicesAmount: input.totalMonthly,
    crmAmount: crmAmount ?? 0,
    showIncludeProducts: true,
    disabled: input.disabled,
  };
}
