'use client';

type MissingInputsProps = {
  readonly serialValues: readonly string[];
  readonly startIndex: number;
  readonly onChangeSerial: (slotIndex: number, serialValue: string) => void;
};

export function BatchSerialMissingInputs({
  serialValues,
  startIndex,
  onChangeSerial,
}: MissingInputsProps) {
  if (serialValues.length === 0) {
    return (
      <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-3 text-center text-xs font-semibold text-emerald-400">
        ✓ Todas as unidades previstas deste lote já foram conferidas!
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
        <span>Campos para as {serialValues.length} unidade(s) faltantes:</span>
        <span className="text-[11px] text-[var(--text-muted)]">Preencha ou bipe cada S/N</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-2 rounded border border-[var(--border-subtle)] bg-[var(--surface-inset)]">
        {serialValues.map((serial, slotIndex) => {
          const unitNumber = startIndex + slotIndex + 1;
          const isFilled = serial.trim().length > 0;
          return (
            <div key={`missing-slot-${slotIndex}`} className="flex flex-col gap-1">
              <label htmlFor={`missing-serial-${slotIndex}`} className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Unidade #{unitNumber}:
              </label>
              <input
                id={`missing-serial-${slotIndex}`}
                type="text"
                value={serial}
                placeholder={`S/N da unidade #${unitNumber}`}
                onChange={(event) => onChangeSerial(slotIndex, event.target.value)}
                className={`w-full rounded border px-2.5 py-1.5 text-xs font-mono font-medium transition-colors focus:outline-none [color-scheme:dark] ${
                  isFilled
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300 font-bold focus:border-emerald-500'
                    : 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
