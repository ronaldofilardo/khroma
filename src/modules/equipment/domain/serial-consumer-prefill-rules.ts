type MovementLike = { readonly requestCode: string | null };
type RequestLike = {
  readonly requestCode: string;
  readonly consumerAccountId?: string | null;
};
type ConsumerOption = { readonly id: string; readonly name: string };

export function resolvePreferredConsumerAccountId(
  movements: readonly MovementLike[],
  requests: readonly RequestLike[],
  availableAccounts: readonly ConsumerOption[],
): string {
  const accountIds = new Set(availableAccounts.map((acc) => acc.id));
  const consumerByCode = new Map<string, string>();
  for (const req of requests) {
    if (req.consumerAccountId && accountIds.has(req.consumerAccountId)) {
      consumerByCode.set(req.requestCode, req.consumerAccountId);
    }
  }
  for (const mv of movements) {
    const matched = mv.requestCode ? consumerByCode.get(mv.requestCode) : undefined;
    if (matched) return matched;
  }
  return availableAccounts[0]?.id ?? '';
}
