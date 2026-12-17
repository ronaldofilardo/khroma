import type { AccountDto, ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ContractTermMonths } from '@/modules/catalog/domain/contract-term-rules';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { resolveProductPrice } from './kit-pricing';
import { createEmptyKitEquipment, type KitEquipmentDraft } from './KitEquipmentDraft';

export type ExistingKitSummary = {
  readonly id: string;
  readonly name: string;
  readonly hardwareProductIds: readonly string[];
  readonly serviceProductIds: readonly string[];
  readonly hardwareCount: number;
  readonly serviceCount: number;
};

/** Agrupa os ativos persistidos por kit existente para permitir adição incremental na aba Kit. */
export function extractExistingKits(account: AccountDto): readonly ExistingKitSummary[] {
  const groups = new Map<string, { name: string; hardwareIds: Set<string>; serviceIds: Set<string>; hwCount: number; svcCount: number }>();

  for (const asset of account.items) {
    if (!asset.equipmentKitId || asset.replacedByItemId !== null) continue;
    if (asset.parentItemId !== null && asset.isHardware) continue;
    const entry = groups.get(asset.equipmentKitId) ?? {
      name: asset.equipmentKitName ?? 'Kit de equipamentos',
      hardwareIds: new Set<string>(),
      serviceIds: new Set<string>(),
      hwCount: 0,
      svcCount: 0,
    };
    if (asset.isHardware) {
      entry.hwCount += 1;
      if (asset.productId) entry.hardwareIds.add(asset.productId);
    } else {
      entry.svcCount += 1;
      if (asset.productId) entry.serviceIds.add(asset.productId);
    }
    groups.set(asset.equipmentKitId, entry);
  }

  return Array.from(groups.entries()).map(([id, summary]) => ({
    id,
    name: summary.name,
    hardwareProductIds: Array.from(summary.hardwareIds),
    serviceProductIds: Array.from(summary.serviceIds),
    hardwareCount: summary.hwCount,
    serviceCount: summary.svcCount,
  }));
}

export function getInitialKitMembers(
  existingKits: readonly ExistingKitSummary[],
  preferredKitId?: string | null,
): KitEquipmentDraft[] {
  if (existingKits.length > 0 && preferredKitId !== 'NEW') return [];
  return [createEmptyKitEquipment()];
}

export function resolveKitFormState(
  existingKits: readonly ExistingKitSummary[],
  targetKitId: string,
  products: readonly ProductOptionDto[],
  membersCount: number,
  servicesCount: number,
  pending: boolean,
  termMonths: ContractTermMonths = 24,
) {
  const targetKit = existingKits.find((entry) => entry.id === targetKitId) ?? null;
  const isAppendMode = targetKit !== null;
  const crmProduct = products.find((product) => product.code === CRM_APP_SERVICE_CODE);
  const crmLicensePrice = crmProduct ? resolveProductPrice(crmProduct, termMonths) : null;
  const hasDraft = membersCount > 0;
  const canSubmit = isAppendMode ? hasDraft || servicesCount > 0 : hasDraft;
  const submitLabel = pending ? 'Salvando…' : isAppendMode ? 'Adicionar ao kit' : 'Criar kit';
  return { targetKit, isAppendMode, crmLicensePrice, canSubmit, submitLabel };
}
