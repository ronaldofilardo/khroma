import { maskConsumerDocument } from '@/modules/contracts/server/consumer-document-mask';
import { extractPhoneDdd } from '@/modules/hierarchy/domain/ddd-region-rules';
import {
  extractGpsSummary,
  summarizeAccountContracts,
  type RawContractSummaryItem,
} from '@/modules/hierarchy/server/support-overview-mapper';
import {
  calculateChargeDaysOverdue,
  classifyOverdueBucket,
  resolvePaymentOriginLabel,
  type OverdueBucket,
  type PaymentOriginLabel,
} from '@/modules/billing/domain/gestor-overdue-rules';
import type { GestorChargeHealthRow } from '@/modules/billing/server/gestor-health-read-types';

export interface IntegratorConsumerOverviewDto {
  readonly id: string;
  readonly name: string;
  readonly documentMasked: string;
  readonly ddd: string | null;
  readonly licensesOn: number;
  readonly licensesOff: number;
  readonly products: readonly string[];
  readonly equipmentSerials: readonly string[];
  readonly installmentNumber: number | null;
  readonly totalInstallments: number | null;
  readonly latestChargeStatus: string | null;
  readonly daysOverdue: number;
  readonly overdueBucket: OverdueBucket;
  readonly paymentOrigin: PaymentOriginLabel;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly addressSnapshot: string | null;
  readonly installedAt: string | null;
}

export type RawOverviewAccount = {
  readonly id: string;
  readonly name: string;
  readonly document: string | null;
  readonly documentEncrypted?: string | null;
  readonly phone: string | null;
  readonly items: readonly RawContractSummaryItem[];
};

export function pickLatestChargeByConsumer(
  rows: readonly GestorChargeHealthRow[],
): ReadonlyMap<string, GestorChargeHealthRow> {
  const latestMap = new Map<string, GestorChargeHealthRow>();
  for (const row of rows) {
    const current = latestMap.get(row.consumerAccountId);
    if (!current || row.dueDate.getTime() > current.dueDate.getTime()) {
      latestMap.set(row.consumerAccountId, row);
    }
  }
  return latestMap;
}

export function mapConsumerOverviewRow(
  account: RawOverviewAccount,
  latestCharge: GestorChargeHealthRow | null,
  now: Date,
): IntegratorConsumerOverviewDto {
  return {
    id: account.id,
    name: account.name,
    documentMasked: maskConsumerDocument(account.documentEncrypted, account.document),
    ddd: extractPhoneDdd(account.phone),
    ...summarizeAccountContracts(account.items),
    installmentNumber: latestCharge?.installmentNumber ?? null,
    totalInstallments: latestCharge?.totalInstallments ?? null,
    latestChargeStatus: latestCharge?.status ?? null,
    daysOverdue: latestCharge ? calculateChargeDaysOverdue(latestCharge.status, latestCharge.dueDate, now) : 0,
    overdueBucket: latestCharge ? classifyOverdueBucket(latestCharge.status, latestCharge.dueDate, now) : 'EM_DIA',
    paymentOrigin: resolvePaymentOriginLabel(latestCharge?.settlementSource),
    ...extractGpsSummary(account.items),
  };
}
