export default function ExecutiveDashboardLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Carregando visão financeira executiva">
      <div className="h-10 w-72 rounded-[var(--radius-sm)] bg-[var(--surface-subtle)]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((slot) => (
          <div key={slot} className="h-28 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-card)]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-72 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-card)]" />
        <div className="h-72 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-card)]" />
      </div>
    </div>
  );
}
