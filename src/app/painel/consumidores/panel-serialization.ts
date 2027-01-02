import { CRM_APP_SERVICE_CODE, isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import { isNonBillableThirdPartyHardware } from '@/modules/contracts/domain/third-party-hardware';
import type { AccountDto, PanelDto } from '@/app/painel/consumidores/dto';
import type {
  RawAvailableStock,
  RawPanel,
} from '@/app/painel/consumidores/raw-panel-types';
import { toAccountDto } from './account-serialization';
import { toProductDtos } from './product-serialization';
import { buildOpenRequestMap } from './open-request-mapping';
import { buildAccountActivation } from './activation-serialization';
import { applyAccountMargins } from './margin-serialization';
import { stripAccountFinancials, stripProductPrices } from './panel-redaction';

function resolveProjectedCrmAddition(
  items: AccountDto['items'],
  crmCatalogPrice: number | null,
): number {
  if (crmCatalogPrice === null) return 0;
  const replacedIds = new Set(items.filter((asset) => asset.replacedByItemId !== null).map((asset) => asset.id));
  const active = items.filter(
    (asset) =>
      asset.replacedByItemId === null &&
      asset.productActive &&
      !isNonBillableThirdPartyHardware(asset) &&
      asset.currentPrice !== null &&
      (!asset.parentItemId || !replacedIds.has(asset.parentItemId)),
  );
  const hasNonCrm = active.some((asset) => !asset.isSystemManaged && !isCrmManagedServiceCode(asset.productCode));
  const hasPersistedCrm = active.some((asset) => asset.isSystemManaged || isCrmManagedServiceCode(asset.productCode));
  return hasNonCrm && !hasPersistedCrm ? crmCatalogPrice : 0;
}

/**
 * Serialização do painel bruto → `PanelDto` (Sprints C e D).
 * Contas, opções de produto com preço vigente, estoque e estado da 1ª licença.
 */
export function toPanelDto(
  raw: RawPanel,
  now: Date,
  availableStock: readonly RawAvailableStock[] = [],
  installedBundles?: ReadonlyMap<string, readonly string[]>,
  options?: { readonly canReadBilling?: boolean },
): PanelDto {
  const canReadBilling = options?.canReadBilling ?? true;
  const products = toProductDtos(raw.products, now, availableStock);
  const crmCatalogPrice = canReadBilling
    ? (products.find((prod) => prod.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null)
    : null;
  const serialsByProduct = new Map(
    products.map((product) => [product.id, product.availableSerials ?? []]),
  );
  const baseAccounts = raw.accounts.map((account) => toAccountDto(account, now));
  const openRequestByItem = buildOpenRequestMap(baseAccounts, raw.openRequests ?? []);
  const rawAccountById = new Map(raw.accounts.map((account) => [account.id, account]));

  const accounts: AccountDto[] = baseAccounts.map((account) => {
    const rawAccount = rawAccountById.get(account.id);
    const activation = buildAccountActivation(
      raw.charges,
      account.id,
      rawAccount?.activationSplit ?? true,
    );
    const projectedCrm = resolveProjectedCrmAddition(account.items, crmCatalogPrice);
    const mappedAccount: AccountDto = {
      ...account,
      ...activation,
      contractedTotal: Number((account.contractedTotal + projectedCrm).toFixed(2)),
      activationSplit: rawAccount?.activationSplit ?? true,
      ...(raw.xeqmateSignals?.get(account.id) ? { logicalSignal: raw.xeqmateSignals.get(account.id) } : {}),
      items: account.items.map((asset) => {
        const bundleSerials = asset.serialNumber ? installedBundles?.get(asset.serialNumber) : undefined;
        return {
          ...asset,
          availableSerials: asset.productId ? (serialsByProduct.get(asset.productId) ?? []) : [],
          ...(bundleSerials && bundleSerials.length > 0 ? { bundleComponentSerials: bundleSerials } : {}),
          openRequest: openRequestByItem.get(asset.id) ?? null,
        };
      }),
    };
    if (!canReadBilling) return stripAccountFinancials(mappedAccount);
    return applyAccountMargins(
      mappedAccount,
      raw.activeMargins ?? [],
      raw.marginDefault ?? null,
      rawAccount?.dueDayLockedAt ?? null,
    );
  });

  return {
    accounts,
    products: canReadBilling ? products : stripProductPrices(products),
  };
}
