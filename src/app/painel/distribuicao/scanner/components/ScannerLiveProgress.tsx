'use client';

import { Heading } from '@/design-system/typography/heading';
type ScannerLiveProgressProps = {
  readonly batchCode: string;
  readonly productCode: string;
  readonly productName: string;
  readonly registeredCount: number;
  readonly expectedQuantity: number;
  readonly isCompleted: boolean;
};

export function ScannerLiveProgress({
  batchCode,
  productCode,
  productName,
  registeredCount,
  expectedQuantity,
  isCompleted,
}: ScannerLiveProgressProps) {
  const percent = Math.min(100, Math.round((registeredCount / expectedQuantity) * 100));

  return (
    <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-xs font-semibold text-[var(--status-info-text)]">
            Lote em Conferência
          </span>
          <Heading as="h2" variant="section" className="font-bold">
            {batchCode}
          </Heading>
          <p className="text-xs text-[var(--color-text-secondary)] font-medium">
            {productCode} — {productName}
          </p>
        </div>

        <div className="text-right">
          <span className="text-2xl font-black text-[var(--color-text-primary)] font-mono">
            {registeredCount}
            <span className="text-xs font-semibold text-[var(--color-text-muted)] font-sans">
              /{expectedQuantity}
            </span>
          </span>
        </div>
      </div>

      <div className="w-full h-2 rounded-full bg-[var(--color-surface-subtle)] overflow-hidden border border-[var(--color-border-subtle)]">
        <div
          className={`h-full transition-[width] duration-300 rounded-full ${
            isCompleted ? 'bg-[var(--status-active-surface)]' : 'bg-[var(--accent-brand)]'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {isCompleted ? (
        <div className="rounded-lg bg-[var(--status-active-surface)] border border-[var(--status-active-border)] p-2 text-center text-xs font-bold text-[var(--status-active-text)] flex items-center justify-center gap-1.5">
          Lote completo! Todas as {expectedQuantity} unidades foram conferidas.
        </div>
      ) : (
        <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] font-medium">
          <span>Progresso da remessa</span>
          <span>{percent}% conferido</span>
        </div>
      )}
    </div>
  );
}
