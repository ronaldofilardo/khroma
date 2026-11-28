import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-rules';
import {
  getAccountKindLabel,
  getContractedMonthlyTotal,
  getEnabledItemsWithoutPrice,
  getMonthlyBillingTotal,
  type AssetStatus,
} from '@/modules/contracts/domain/contracts-rules';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

/**
 * DTOs serializáveis do painel do Integrador (Sprints C e D).
 * O servidor converte Decimal e Date em primitivos e apura o faturamento
 * (só itens LIGADOS com preço vigente) antes de passar aos componentes.
 */

export type AssetDto = {
  readonly id: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productActive: boolean;
  readonly parentItemId: string | null;
  readonly parentIsActive: boolean;
  readonly equipmentComboId: string | null;
  readonly equipmentComboName: string | null;
  readonly replacedByItemId: string | null;
  readonly isSystemManaged: boolean;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly productLabel: string;
  readonly isHardware: boolean;
  readonly status: AssetStatus;
  readonly currentPrice: number | null;
  readonly enabledAt: string | null;
  readonly disabledAt: string | null;
};

export type AccountDto = {
  readonly id: string;
  readonly name: string;
  readonly kindLabel: string;
  readonly dueDay: number;
  readonly monthlyTotal: number;
  readonly contractedTotal: number;
  readonly enabledWithoutPrice: number;
  readonly items: readonly AssetDto[];
};

export type AssociatedServiceOptionDto = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly currentPrice: number | null;
};

export type ProductOptionDto = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly hasComodato: boolean;
  readonly currentPrice: number | null;
  readonly associatedServices: readonly AssociatedServiceOptionDto[];
  readonly availableSerials?: readonly { readonly serialNumber: string; readonly batchCode?: string | null }[];
};

export type PanelDto = {
  readonly accounts: readonly AccountDto[];
  readonly products: readonly ProductOptionDto[];
};

type DecimalLike = { toString(): string };

type RawPrice = {
  readonly validFrom: Date;
  readonly validTo: Date | null;
  readonly amount: DecimalLike;
};

type RawAsset = {
  readonly id: string;
  readonly productId: string;
  readonly parentItemId?: string | null;
  readonly description: string;
  readonly serialNumber?: string | null;
  readonly status: string;
  readonly enabledAt: Date | null;
  readonly disabledAt: Date | null;
  readonly product: {
    readonly code: string;
    readonly name: string;
    readonly active: boolean;
    readonly isHardware?: boolean;
    readonly licensePrices?: readonly RawPrice[];
  };
  readonly equipmentCombo: { readonly id: string; readonly name: string } | null;
  readonly replacedByItemId?: string | null;
};

type RawAccount = {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly dueDay: number;
  readonly items: readonly RawAsset[];
};

type RawProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware?: boolean;
  readonly hasComodato?: boolean;
  readonly licensePrices?: readonly RawPrice[];
  readonly hardwareServiceLinks?: readonly {
    readonly kind?: string;
    readonly service: {
      readonly id: string;
      readonly code: string;
      readonly name: string;
      readonly active: boolean;
      readonly licensePrices?: readonly RawPrice[];
    };
  }[];
};

type RawPanel = {
  readonly accounts: readonly RawAccount[];
  readonly products: readonly RawProduct[];
};

type RawAvailableStock = {
  readonly serialNumber: string;
  readonly product: { readonly id: string };
  readonly batch?: { readonly code: string } | null;
};

function toAssetDto(raw: RawAsset, now: Date): AssetDto {
  const price = raw.product.licensePrices
    ? findCurrentLicensePrice(raw.product.licensePrices, now)
    : null;

  return {
    id: raw.id,
    productId: raw.productId,
    productCode: raw.product.code,
    productActive: raw.product.active,
    parentItemId: raw.parentItemId ?? null,
    parentIsActive: raw.parentItemId == null,
    equipmentComboId: raw.equipmentCombo?.id ?? null,
    equipmentComboName: raw.equipmentCombo?.name ?? null,
    replacedByItemId: raw.replacedByItemId ?? null,
    isSystemManaged: raw.product.code === CRM_APP_SERVICE_CODE,
    description: raw.description,
    serialNumber: raw.serialNumber ?? null,
    productLabel: `${raw.product.code} — ${raw.product.name}`,
    isHardware: Boolean(raw.product.isHardware),
    status: raw.status === 'LIGADO' ? 'LIGADO' : 'DESLIGADO',
    currentPrice: price === null ? null : Number(String(price.amount)),
    enabledAt: raw.enabledAt === null ? null : raw.enabledAt.toISOString(),
    disabledAt: raw.disabledAt === null ? null : raw.disabledAt.toISOString(),
  };
}

export function toPanelDto(
  raw: RawPanel,
  now: Date,
  availableStock: readonly RawAvailableStock[] = [],
): PanelDto {
  const accounts: AccountDto[] = raw.accounts.map((account) => {
    const mappedAssets = account.items.map((asset) => toAssetDto(asset, now));
    const activeParentIds = new Set(
      mappedAssets
        .filter(
          (asset) =>
            asset.parentItemId === null &&
            asset.isHardware &&
            asset.status === 'LIGADO' &&
            asset.productActive,
        )
        .map((asset) => asset.id),
    );
    const hasEligibleUse = mappedAssets.some(
      (asset) =>
        asset.status === 'LIGADO' &&
        asset.productActive &&
        asset.productCode !== CRM_APP_SERVICE_CODE &&
        (asset.parentItemId === null || activeParentIds.has(asset.parentItemId)),
    );
    const assets = mappedAssets.map((asset) => {
      const parentIsActive =
        asset.parentItemId === null || activeParentIds.has(asset.parentItemId);
      const shouldDisplayDisabled =
        !parentIsActive ||
        (asset.isSystemManaged && (!hasEligibleUse || !asset.productActive));
      return {
        ...asset,
        parentIsActive,
        status: shouldDisplayDisabled ? ('DESLIGADO' as const) : asset.status,
      };
    });
    const billingLines = assets
      .filter(
        (asset) =>
          asset.status === 'LIGADO' &&
          asset.productActive &&
          (asset.productCode !== CRM_APP_SERVICE_CODE || hasEligibleUse) &&
          (asset.parentItemId === null || activeParentIds.has(asset.parentItemId)),
      )
      .map((asset) => ({
        status: asset.status,
        currentPrice: asset.currentPrice,
      }));
    return {
      id: account.id,
      name: account.name,
      kindLabel: getAccountKindLabel(account.kind),
      dueDay: account.dueDay,
      monthlyTotal: getMonthlyBillingTotal(billingLines),
      contractedTotal: getContractedMonthlyTotal(billingLines),
      enabledWithoutPrice: getEnabledItemsWithoutPrice(billingLines),
      items: assets,
    };
  });

  const products: ProductOptionDto[] = raw.products.map((product) => {
    const price = product.licensePrices ? findCurrentLicensePrice(product.licensePrices, now) : null;
    const associatedServices: AssociatedServiceOptionDto[] = (product.hardwareServiceLinks ?? [])
      .filter((link) => link.kind !== 'OBRIGATORIO' && link.service.active)
      .map((link) => {
        const srvPrice = link.service.licensePrices
          ? findCurrentLicensePrice(link.service.licensePrices, now)
          : null;
        return {
          id: link.service.id,
          code: link.service.code,
          name: link.service.name,
          currentPrice: srvPrice === null ? null : Number(String(srvPrice.amount)),
        };
      });

    const availableSerials = availableStock
      .filter((inv) => inv.product.id === product.id)
      .map((inv) => ({ serialNumber: inv.serialNumber, batchCode: inv.batch?.code ?? null }));

    return {
      id: product.id,
      code: product.code,
      name: product.name,
      isHardware: Boolean(product.isHardware),
      hasComodato: Boolean(product.hasComodato),
      currentPrice: price === null ? null : Number(String(price.amount)),
      associatedServices,
      availableSerials,
    };
  });

  return { accounts, products };
}
