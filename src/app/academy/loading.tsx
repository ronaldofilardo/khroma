export default function AcademyLoading() {
  return (
    <div
      role="status"
      aria-label="Carregando conteúdo da academia"
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-6"
    >
      <div className="flex flex-col gap-2">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-[var(--surface-inset)]" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-[var(--surface-subtle)]" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((slot) => (
          <div
            key={slot}
            className="h-40 w-full animate-pulse rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]"
          />
        ))}
      </div>
    </div>
  );
}
