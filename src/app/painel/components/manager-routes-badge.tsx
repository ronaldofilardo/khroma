'use client';

export function ManagerRoutesBadge({
  routes,
}: {
  readonly routes: readonly { readonly ddd: string; readonly regionName: string }[];
}) {
  if (routes.length === 0) {
    return (
      <span className="text-[var(--status-pending-text)] font-medium">
        Nenhum DDD vinculado (gerencie em &quot;Roteamento por DDD&quot;)
      </span>
    );
  }

  const region = routes[0]?.regionName ?? '';
  return (
    <div className="flex flex-wrap items-center gap-1">
      {region && <span className="text-[var(--color-text-primary)]">{region}:</span>}
      {routes.map((route) => (
        <span
          key={route.ddd}
          className="rounded bg-[var(--status-info-surface)] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[var(--status-info-text)]"
        >
          DDD {route.ddd}
        </span>
      ))}
    </div>
  );
}
