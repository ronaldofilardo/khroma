import type { EquipmentRequestDto } from './types';

export type IntegratorRequestGroup = {
  readonly groupKey: string;
  readonly totalQuantity: number;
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

  return Array.from(grouped.entries()).map(([groupKey, entries]) => ({
    groupKey,
    totalQuantity: entries.reduce((sum, req) => sum + req.quantity, 0),
    requests: entries,
  }));
}
