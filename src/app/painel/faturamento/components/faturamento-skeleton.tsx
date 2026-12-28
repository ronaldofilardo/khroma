export function FaturamentoSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando dados de faturamento"
      aria-busy="true"
      className="flex w-full flex-col gap-4"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="h-24 w-full animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]"
          />
        ))}
      </div>
      <div className="h-10 w-72 animate-pulse rounded-lg bg-[var(--surface-inset)]" />
      <div className="h-96 w-full animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]" />
    </div>
  );
}
