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
        className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-3 py-1.5 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      )}
    </div>
  );
}
