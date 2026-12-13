import type { ReportLineDraft } from './closing-report-lines-service';
import type { LicenseTiming } from '@/modules/billing/domain/license-cycle-rules';
import { computeProrataAmount } from '@/modules/billing/domain/license-cycle-rules';

interface LicenseDraftInput {
  readonly organizationId: string;
  readonly account: { readonly id: string; readonly name: string; readonly dueDay: number };
  readonly asset: { readonly id: string; readonly productId: string | null; readonly description: string };
  readonly timing: Exclude<LicenseTiming, { kind: 'SKIP' }>;
  readonly unitPrice: number;
}

/** Linha de licença do fechamento: 2ª pro-rata ou 3ª+ cheia. */
export function buildLicenseDraft(input: LicenseDraftInput): ReportLineDraft {
  const { organizationId, account, asset, timing, unitPrice } = input;
  const base = {
    organizationId,
    type: 'LICENSE' as const,
    contractItemId: asset.id,
    productId: asset.productId,
    consumerAccountId: account.id,
    quantity: 1,
  };
  const label = `${account.name} — ${asset.description}`;

  if (timing.kind === 'PRORATA') {
    const { amount, daysDiff } = computeProrataAmount(timing.activationDate, unitPrice, account.dueDay);
    return {
      ...base,
      description: `${label} (2ª parcela pro-rata, ${daysDiff} dias)`.slice(0, 200),
      unitPrice: amount,
      amount,
      licenseCycle: 2,
    };
  }
  return {
    ...base,
    description: label.slice(0, 200),
    unitPrice,
    amount: unitPrice,
    licenseCycle: timing.cycle,
  };
}
