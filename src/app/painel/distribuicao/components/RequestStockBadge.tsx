type BadgeProps = {
  readonly isPending: boolean;
  readonly matchingStockCount?: number;
  readonly quantity: number;
};

export function RequestStockBadge({ isPending, matchingStockCount, quantity }: BadgeProps) {
  if (!isPending || typeof matchingStockCount !== 'number') return null;

  if (matchingStockCount >= quantity) {
    return (
      <div className="mt-0.5">
        <span className="inline-block rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-active-text)]">
          ✓ {matchingStockCount} em estoque
        </span>
      </div>
    );
  }

  if (matchingStockCount > 0) {
    return (
      <div className="mt-0.5">
        <span className="inline-block rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          ⚠ {matchingStockCount} de {quantity} em estoque
        </span>
      </div>
    );
  }

  return (
    <div className="mt-0.5">
      <span className="inline-block rounded bg-[var(--status-danger-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-danger-text)]">
        ✕ 0 em estoque local
      </span>
    </div>
  );
}
