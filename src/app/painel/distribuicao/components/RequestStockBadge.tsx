'use client';

import type { KitStockBreakdown } from '@/modules/equipment/domain/kit-stock-shortage-rules';

type BadgeProps = {
  readonly isPending: boolean;
  readonly matchingStockCount?: number;
  readonly quantity: number;
  readonly kitBreakdown?: KitStockBreakdown | null;
};

function formatKitParts(breakdown: KitStockBreakdown): string {
  const parentPart = `P: ${breakdown.parent.inStock}/${breakdown.parent.required}`;
  if (!breakdown.cameras) return parentPart;
  return `${parentPart}, C: ${breakdown.cameras.inStock}/${breakdown.cameras.required}`;
}

function KitStockBadge({ breakdown }: { readonly breakdown: KitStockBreakdown }) {
  const parts = formatKitParts(breakdown);
  if (breakdown.canAssembleAtLeastOne && !breakdown.hasShortage) {
    return (
      <div className="mt-0.5">
        <span className="inline-block rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-active-text)]">
          ✓ Estoque p/ {breakdown.remainingKits} kit(s)
        </span>
      </div>
    );
  }
  if (breakdown.canAssembleAtLeastOne) {
    return (
      <div className="mt-0.5">
        <span className="inline-block rounded bg-[var(--status-pending-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          ⚠ Estoque parcial ({parts})
        </span>
      </div>
    );
  }
  if (!breakdown.hasShortage) {
    return (
      <div className="mt-0.5">
        <span className="inline-block rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-info-text)]">
          Em trânsito do Suporte ({parts})
        </span>
      </div>
    );
  }
  return (
    <div className="mt-0.5">
      <span className="inline-block rounded bg-[var(--status-danger-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-danger-text)]">
        ✕ Falta p/ montar ({parts})
      </span>
    </div>
  );
}

export function RequestStockBadge({ isPending, matchingStockCount, quantity, kitBreakdown }: BadgeProps) {
  if (!isPending) return null;
  if (kitBreakdown) return <KitStockBadge breakdown={kitBreakdown} />;
  if (typeof matchingStockCount !== 'number') return null;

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
