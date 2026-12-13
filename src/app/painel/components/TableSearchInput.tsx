'use client';

type SearchProps = {
  readonly value: string;
  readonly onChange: (nextValue: string) => void;
  readonly placeholder: string;
  readonly label: string;
};

export function TableSearchInput({ value, onChange, placeholder, label }: SearchProps) {
  return (
    <div className="relative w-full sm:w-72">
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="w-full rounded border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-3 py-1.5 pr-7 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--status-info-text)]"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          ✕
        </button>
      )}
    </div>
  );
}
