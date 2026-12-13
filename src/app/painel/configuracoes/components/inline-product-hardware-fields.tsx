'use client';

export function InlineProductHardwareFields({
  values,
}: {
  readonly values?: Readonly<Record<string, string>>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded border border-dashed border-[var(--border-default)] p-2.5 bg-[var(--surface-canvas)]">
      <label className="flex items-center gap-1.5 cursor-pointer">
        <input
          type="checkbox"
          name="isHardware"
          value="true"
          defaultChecked={values?.['isHardware'] === 'true'}
          className="rounded border-[var(--border-default)] text-[var(--status-info-text)] focus:ring-[var(--status-info-text)]"
        />
        <span className="text-[var(--text-primary)] font-medium">Hardware Físico</span>
      </label>
      <label className="flex items-center gap-1.5 cursor-pointer">
        <input
          type="checkbox"
          name="hasComodato"
          value="true"
          defaultChecked={values?.['hasComodato'] === 'true'}
          className="rounded border-[var(--border-default)] text-[var(--status-info-text)] focus:ring-[var(--status-info-text)]"
        />
        <span className="text-[var(--text-primary)] font-medium">Em Comodato</span>
      </label>
      <div className="flex items-center gap-1 ml-auto">
        <span className="text-[var(--text-secondary)]">Meses:</span>
        <input
          name="comodatoMonths"
          type="number"
          min={1}
          max={120}
          placeholder="12"
          defaultValue={values?.['comodatoMonths']}
          className="w-16 rounded border border-[var(--border-default)] bg-[var(--surface-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]"
        />
      </div>
    </div>
  );
}
