import { CRM_APP_SERVICE_CODE, isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import type { ComposerPreviewData } from './composer-preview';
import { buildSavedNamesSummary, formatMergedDetail, type SavedNamesSummary } from './succinct-summary-list';
import { buildTermPriceMap, resolveSavedAssetPrice } from './term-price-lookup';

export type AccountSavedTotals = {
  readonly hasSavedBillable: boolean;
  readonly equipmentCount: number;
  readonly equipmentAmount: number;
  readonly serviceCount: number;
  readonly serviceAmount: number;
  readonly crmAmount: number | null;
};

/** Soma todos os itens persistidos da conta usando o catálogo projetado para o prazo ativo. */
export function computeAccountSavedTotals(account: AccountDto, products: readonly ProductOptionDto[]): AccountSavedTotals {
  const priceMap = buildTermPriceMap(products);
  const catalogCrmPrice = products.find((prod) => prod.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const replacedIds = new Set(account.items.filter((asset) => asset.replacedByItemId !== null).map((asset) => asset.id));
  const active = account.items.filter(
    (asset) =>
      asset.replacedByItemId === null && asset.productActive && !asset.isThirdPartyHardware &&
      !isNonBillableThirdPartyHardware(asset) && (!asset.parentItemId || !replacedIds.has(asset.parentItemId)),
  );
  const equipments = active.filter((asset) => asset.isHardware && resolveSavedAssetPrice(asset, priceMap) !== null);
  const services = active.filter(
    (asset) => !asset.isHardware && !asset.isSystemManaged && !isCrmManagedServiceCode(asset.productCode) && resolveSavedAssetPrice(asset, priceMap) !== null,
  );
  const persistedCrm = active.find((asset) => asset.isSystemManaged || isCrmManagedServiceCode(asset.productCode));
  const equipmentAmount = Number(equipments.reduce((sum, asset) => sum + (resolveSavedAssetPrice(asset, priceMap) ?? 0), 0).toFixed(2));
  const serviceAmount = Number(services.reduce((sum, asset) => sum + (resolveSavedAssetPrice(asset, priceMap) ?? 0), 0).toFixed(2));
  const hasSavedBillable = equipments.length + services.length > 0;
  const persistedCrmPrice = persistedCrm ? resolveSavedAssetPrice(persistedCrm, priceMap) : null;

  return {
    hasSavedBillable,
    equipmentCount: equipments.length,
    equipmentAmount,
    serviceCount: services.length,
    serviceAmount,
    crmAmount: hasSavedBillable ? (persistedCrmPrice ?? catalogCrmPrice) : 0,
  };
}

/** Combina totais persistidos da conta com o rascunho da aba ativa sem duplicar a licença CRM. */
export function mergeAccountWithDraftPreview(
  saved: AccountSavedTotals,
  draft: ComposerPreviewData,
  catalogCrmPrice: number | null,
  names?: SavedNamesSummary,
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
        label: draft.equipmentAmount > 0 ? `Equipamentos (${saved.equipmentCount} + rascunho)` : `Equipamentos (${saved.equipmentCount})`,
        amount: totalEquipment,
        detail: formatMergedDetail(names?.equipmentSummary, saved.equipmentCount, draft.equipmentAmount, formatMoney(draft.equipmentAmount), 'Nenhum equipamento vinculado.'),
      },
      {
        label: draft.servicesAmount > 0 ? `Serviços (${saved.serviceCount} + rascunho)` : `Serviços (${saved.serviceCount})`,
        amount: totalServices,
        detail: formatMergedDetail(names?.serviceSummary, saved.serviceCount, draft.servicesAmount, formatMoney(draft.servicesAmount), 'Nenhum serviço vinculado.'),
      },
      { label: 'Licença básica CRM', amount: crmAmount, detail: '1× por conta (compartilhada).' },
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
  return mergeAccountWithDraftPreview(
    computeAccountSavedTotals(account, products),
    draft,
    catalogCrmPrice,
    buildSavedNamesSummary(account),
  );
}
