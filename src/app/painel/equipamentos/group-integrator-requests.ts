import {
  summarizeRequestReceipt,
  type RequestReceiptSummary,
} from '@/modules/equipment/domain/request-receipt-summary-rules';
import type { EquipmentRequestDto } from './types';

export type IntegratorRequestGroup = {
  readonly groupKey: string;
  readonly totalQuantity: number;
  readonly receiptSummary: RequestReceiptSummary;
  readonly requests: readonly EquipmentRequestDto[];
};

export function groupIntegratorRequests(
  requests: readonly EquipmentRequestDto[],
): IntegratorRequestGroup[] {
  const grouped = new Map<string, EquipmentRequestDto[]>();

  for (const req of requests) {
    const key = [
      req.product.id,
      req.status,
      req.destination,
      req.isKit ? 'kit' : 'std',
      req.consumerAccountId ?? '',
    ].join(':');
    const bucket = grouped.get(key) ?? [];
    bucket.push(req);
    grouped.set(key, bucket);
  }

  return Array.from(grouped.entries()).map(([groupKey, entries]) => {
    const totalQuantity = entries.reduce((sum, req) => sum + req.quantity, 0);
    const fulfillments = entries.flatMap((req) => req.fulfillments ?? []);
    const fallbackCount = entries.reduce((sum, req) => sum + (req._count?.fulfillments ?? 0), 0);

    return {
      groupKey,
      totalQuantity,
      receiptSummary: summarizeRequestReceipt({
        quantity: totalQuantity,
        isKit: entries[0]?.isKit,
        fulfillments,
        _count: { fulfillments: fallbackCount },
      }),
      requests: entries,
    };
  });
}
