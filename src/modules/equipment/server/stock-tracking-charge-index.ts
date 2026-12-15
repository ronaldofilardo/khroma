import type { LicenseChargeSnapshot } from '../domain/stock-license-rules';

type ChargeWithItems = LicenseChargeSnapshot & {
  readonly items: readonly {
    readonly contractItemId: string | null;
    readonly contractItemLinks: readonly { readonly contractItemId: string }[];
  }[];
};

export function collectUniqueCharges(
  contractIds: readonly string[],
  chargesByContract: Map<string, LicenseChargeSnapshot[]>,
): LicenseChargeSnapshot[] {
  const unique = new Map<string, LicenseChargeSnapshot>();
  for (const cid of contractIds) {
    for (const charge of chargesByContract.get(cid) ?? []) {
      unique.set(`${charge.period}-${charge.dueDate.getTime()}-${charge.status}`, charge);
    }
  }
  return Array.from(unique.values());
}

export function indexChargesByContractId(
  charges: readonly ChargeWithItems[],
): Map<string, LicenseChargeSnapshot[]> {
  const index = new Map<string, LicenseChargeSnapshot[]>();
  for (const charge of charges) {
    const linkedIds = new Set<string>();
    for (const line of charge.items) {
      if (line.contractItemId) linkedIds.add(line.contractItemId);
      for (const link of line.contractItemLinks) linkedIds.add(link.contractItemId);
    }
    for (const contractId of linkedIds) {
      const bucket = index.get(contractId) ?? [];
      bucket.push(charge);
      index.set(contractId, bucket);
    }
  }
  return index;
}
