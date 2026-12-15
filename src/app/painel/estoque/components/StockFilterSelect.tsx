'use client';

const SELECT_CLS = 'rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs text-[var(--color-text-primary)]';

type FilterSelectProps = {
  readonly label: string;
  readonly value: string;
  readonly placeholder: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly onChange: (val: string) => void;
};

export function StockFilterSelect({ label, value, placeholder, options, onChange }: FilterSelectProps) {
  return (
    <select aria-label={label} value={value} onChange={(ev) => onChange(ev.target.value)} className={SELECT_CLS}>
      <option value="">{placeholder}</option>
      {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
    </select>
  );
}
