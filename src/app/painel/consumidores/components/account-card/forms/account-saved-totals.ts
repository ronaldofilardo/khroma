import { CRM_APP_SERVICE_CODE, isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import type { ComposerPreviewData } from './composer-preview';

export type AccountSavedTotals = {
  readonly hasSavedBillable: boolean;
  readonly equipmentCount: number;
  readonly equipmentAmount: number;
  readonly serviceCount: number;
  readonly serviceAmount: number;
  readonly crmAmount: number | null;
};

/** Soma todos os itens persistidos da conta (mesmo DESLIGADO / sem S/N). */
export function computeAccountSavedTotals(
  account: AccountDto,
  products: readonly ProductOptionDto[],
): AccountSavedTotals {
  const catalogCrmPrice = products.find((prod) => prod.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const replacedIds = new Set(account.items.filter((asset) => asset.replacedByItemId !== null).map((asset) => asset.id));
  const active = account.items.filter(
    (asset) =>
      asset.replacedByItemId === null &&
      asset.productActive &&
      !asset.isThirdPartyHardware &&
      !isNonBillableThirdPartyHardware(asset) &&
      (!asset.parentItemId || !replacedIds.has(asset.parentItemId)),
  );
  const equipments = active.filter((asset) => asset.isHardware && asset.currentPrice !== null);
  const services = active.filter(
    (asset) => !asset.isHardware && !asset.isSystemManaged && !isCrmManagedServiceCode(asset.productCode) && asset.currentPrice !== null,
  );
  const persistedCrm = active.find((asset) => asset.isSystemManaged || isCrmManagedServiceCode(asset.productCode));
  const equipmentAmount = Number(equipments.reduce((sum, asset) => sum + (asset.currentPrice ?? 0), 0).toFixed(2));
  const serviceAmount = Number(services.reduce((sum, asset) => sum + (asset.currentPrice ?? 0), 0).toFixed(2));
  const hasSavedBillable = equipments.length + services.length > 0;

  return {
    hasSavedBillable,
    equipmentCount: equipments.length,
    equipmentAmount,
    serviceCount: services.length,
    serviceAmount,
    crmAmount: hasSavedBillable ? (persistedCrm?.currentPrice ?? catalogCrmPrice) : 0,
  };
}

/** Combina totais persistidos da conta com o rascunho da aba ativa sem duplicar a licença CRM. */
export function mergeAccountWithDraftPreview(
  saved: AccountSavedTotals,
  draft: ComposerPreviewData,
  catalogCrmPrice: number | null,
): ComposerPreviewData {
  if (!saved.hasSavedBillable) return draft;

  const hasDraft = draft.equipmentAmount > 0 || draft.servicesAmount > 0;
  const totalEquipment = Number((saved.equipmentAmount + draft.equipmentAmount).toFixed(2));
  const totalServices = Number((saved.serviceAmount + draft.servicesAmount).toFixed(2));
  const crmAmount = saved.crmAmount ?? catalogCrmPrice;
  const dueNow = crmAmount === null ? null : Number((totalEquipment + totalServices + crmAmount).toFixed(2));

  return {
    dueNow,
    dueLabel: hasDraft ? 'Total mensal projetado (conta + rascunho)' : 'Total mensal previsto da conta',
    rows: [
      {
        label: draft.equipmentAmount > 0 ? `Equipamentos (${saved.equipmentCount} na conta + rascunho)` : `Equipamentos na conta (${saved.equipmentCount})`,
        amount: totalEquipment,
        detail: draft.equipmentAmount > 0
          ? `${formatMoney(saved.equipmentAmount)} na conta + ${formatMoney(draft.equipmentAmount)} no rascunho.`
          : 'Hardwares Khroma vinculados na conta (mesmo aguardando remessa ou ativação).',
      },
      {
        label: draft.servicesAmount > 0 ? `Serviços (${saved.serviceCount} na conta + rascunho)` : `Serviços na conta (${saved.serviceCount})`,
        amount: totalServices,
        detail: draft.servicesAmount > 0
          ? `${formatMoney(saved.serviceAmount)} na conta + ${formatMoney(draft.servicesAmount)} no rascunho.`
          : 'Licenças de serviço vinculadas na conta.',
      },
      {
        label: 'Licença básica CRM',
        amount: crmAmount,
        detail: 'Compartilhada 1× por conta (aplicada quando há item faturável).',
      },
    ],
    notice: hasDraft ? draft.notice : 'Inclui todos os itens vinculados na conta, mesmo aguardando instalação ou ativação.',
    equipmentAmount: totalEquipment,
    servicesAmount: totalServices,
    crmAmount: crmAmount ?? 0,
    showIncludeProducts: draft.showIncludeProducts || saved.equipmentAmount > 0,
    disabled: draft.disabled,
  };
}

/** Atalho para resolver diretamente a prévia combinada (conta salva + rascunho). */
export function resolveEffectiveComposerPreview(
  account: AccountDto,
  products: readonly ProductOptionDto[],
  draft: ComposerPreviewData,
): ComposerPreviewData {
  const catalogCrmPrice = products.find((prod) => prod.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  return mergeAccountWithDraftPreview(computeAccountSavedTotals(account, products), draft, catalogCrmPrice);
}
