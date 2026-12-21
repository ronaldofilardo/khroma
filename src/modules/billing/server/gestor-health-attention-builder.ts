import {
  calculateChargeDaysOverdue,
  classifyOverdueBucket,
  resolvePaymentOriginLabel,
} from '@/modules/billing/domain/gestor-overdue-rules';
import type { GestorHealthDataset } from './gestor-health-repository';
import type { GestorChargeHealthRow, GestorConsumerAttentionDto } from './gestor-health-read-types';

export function countOverdueBuckets(charges: readonly GestorChargeHealthRow[], now: Date) {
  let overdue1to30Count = 0;
  let overdue31to60Count = 0;
  let overdue60PlusCount = 0;
  for (const row of charges) {
    const bucket = classifyOverdueBucket(row.status, row.dueDate, now);
    if (bucket === 'ATRASO_1_30') overdue1to30Count += 1;
    else if (bucket === 'ATRASO_31_60') overdue31to60Count += 1;
    else if (bucket === 'ATRASO_60_MAIS') overdue60PlusCount += 1;
  }
  return {
    overdue1to30Count,
    overdue31to60Count,
    overdue60PlusCount,
    overdueTotalCount: overdue1to30Count + overdue31to60Count + overdue60PlusCount,
  };
}

export function buildConsumersInAttention(
  dataset: GestorHealthDataset,
  now: Date,
): GestorConsumerAttentionDto[] {
  const orgNames = new Map(dataset.integrators.map((integ) => [integ.id, integ.name]));
  const consumerMap = new Map(dataset.consumers.map((consumer) => [consumer.id, consumer]));
  const worstByConsumer = new Map<string, GestorConsumerAttentionDto>();
  for (const row of dataset.charges) {
    const bucket = classifyOverdueBucket(row.status, row.dueDate, now);
    if (bucket === 'EM_DIA') continue;
    const daysOverdue = calculateChargeDaysOverdue(row.status, row.dueDate, now);
    const current = worstByConsumer.get(row.consumerAccountId);
    if (current && current.daysOverdue >= daysOverdue) continue;
    const consumer = consumerMap.get(row.consumerAccountId);
    worstByConsumer.set(row.consumerAccountId, {
      consumerId: row.consumerAccountId,
      consumerName: consumer?.name ?? 'Cliente',
      integratorId: row.organizationId,
      integratorName: orgNames.get(row.organizationId) ?? 'Integrador',
      installmentNumber: row.installmentNumber,
      totalInstallments: row.totalInstallments,
      period: row.period,
      status: row.status,
      daysOverdue,
      overdueBucket: bucket,
      paymentOrigin: resolvePaymentOriginLabel(row.settlementSource),
    });
  }
  return [...worstByConsumer.values()].sort((left, right) => right.daysOverdue - left.daysOverdue);
}
