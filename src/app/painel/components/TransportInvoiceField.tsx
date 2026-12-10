'use client';

export function TransportInvoiceField({
  id = 'transportInvoiceNumber',
  required = true,
}: {
  readonly id?: string;
  readonly required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="block text-xs font-semibold text-[var(--color-text-primary)]">
        NF de Transporte / Remessa:
      </label>
      <input
        id={id}
        name="transportInvoiceNumber"
        type="text"
        required={required}
        minLength={3}
        maxLength={100}
        placeholder="Ex: NF-e 000456789"
        className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-3 py-1.5 font-mono text-xs text-[var(--color-text-primary)]"
      />
    </div>
  );
}
