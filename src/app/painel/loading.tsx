export default function PainelLoading() {
  return (
    <div
      role="status"
      aria-label="Carregando conteúdo do painel"
      aria-busy="true"
      className="flex w-full flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <div className="h-7 w-56 animate-pulse rounded-lg bg-[var(--surface-inset)]" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-[var(--surface-subtle)]" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="h-24 w-full animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]"
          />
        ))}
      </div>

      <div className="h-64 w-full animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]" />
    </div>
  );
}
