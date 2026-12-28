'use client';

type ExistingItem = {
  readonly id: string;
  readonly serialNumber: string;
  readonly product?: { readonly code?: string; readonly name: string } | null;
};

type ExistingListProps = {
  readonly inventories: readonly ExistingItem[];
  readonly totalExpected: number;
};

export function BatchSerialExistingList({ inventories, totalExpected }: ExistingListProps) {
  if (inventories.length === 0) {
    return (
      <div className="rounded border border-dashed border-[var(--border-subtle)] p-2 text-center text-xs text-[var(--text-muted)]">
        Nenhum serial conferido anteriormente neste lote.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-[var(--text-secondary)]">Seriais já conferidos no lote:</span>
        <span className="text-[var(--status-active-text)] font-mono text-[11px]">
          {inventories.length} de {totalExpected} conferidos
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)]">
        {inventories.map((inventory) => {
          const productLabel = inventory.product
            ? (inventory.product.code ? `${inventory.product.code} — ${inventory.product.name}` : inventory.product.name)
            : null;
          return (
            <span
              key={inventory.id}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-[var(--status-active-surface)] text-[var(--status-active-text)] border border-[var(--status-active-border)]"
            >
              <span>OK</span>
              <span>{inventory.serialNumber}</span>
              {productLabel && (
                <span className="font-sans text-[10px] opacity-80">({productLabel})</span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
