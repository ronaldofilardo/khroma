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
        <span className="inline-block rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
          ✓ {matchingStockCount} em estoque
        </span>
      </div>
    );
  }

  if (matchingStockCount > 0) {
    return (
      <div className="mt-0.5">
        <span className="inline-block rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
          ⚠ {matchingStockCount} de {quantity} em estoque
        </span>
      </div>
    );
  }

  return (
    <div className="mt-0.5">
      <span className="inline-block rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-red-400">
        ✕ 0 em estoque local
      </span>
    </div>
  );
}
