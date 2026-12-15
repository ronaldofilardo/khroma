import { isCrmManagedServiceCode } from '@/modules/contracts/domain/consumer-crm';
import type { AccountDto } from '@/app/painel/consumidores/dto';

/** Extrai o nome legível (sem prefixo "KMS-0000 — ") e agrupa em formato sucinto "2× Nome". */
function cleanLabel(raw: string): string {
  const parts = raw.split('—');
  return (parts.length > 1 ? parts.slice(1).join('—') : raw).trim();
}

export function formatSuccinctNames(names: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const raw of names) {
    const label = cleanLabel(raw);
    if (!label) continue;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, qty]) => `${qty}× ${label}`)
    .join(' · ');
}

export type SavedNamesSummary = {
  readonly equipmentSummary?: string;
  readonly serviceSummary?: string;
};

export function buildSavedNamesSummary(account: AccountDto): SavedNamesSummary {
  const active = account.items.filter(
    (asset) => asset.replacedByItemId === null && asset.productActive && !asset.isThirdPartyHardware,
  );
  return {
    equipmentSummary: formatSuccinctNames(active.filter((asset) => asset.isHardware).map((asset) => asset.productLabel)),
    serviceSummary: formatSuccinctNames(
      active
        .filter((asset) => !asset.isHardware && !asset.isSystemManaged && !isCrmManagedServiceCode(asset.productCode))
        .map((asset) => asset.description),
    ),
  };
}

export function formatMergedDetail(
  savedText: string | undefined,
  savedCount: number,
  draftAmount: number,
  draftFormatted: string,
  emptyLabel: string,
): string {
  const base = savedText || (savedCount > 0 ? `${savedCount} na conta` : '');
  const parts = [base, draftAmount > 0 ? `+ rascunho (${draftFormatted})` : ''].filter(Boolean);
  return parts.join(' · ') || emptyLabel;
}
