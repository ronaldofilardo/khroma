export function EquipamentosSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando equipamentos do integrador"
      aria-busy="true"
      className="flex w-full flex-col gap-4"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="h-24 w-full animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]"
          />
        ))}
      </div>
      <div className="h-12 w-full animate-pulse rounded-lg bg-[var(--surface-inset)]" />
      <div className="h-80 w-full animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]" />
    </div>
  );
}
