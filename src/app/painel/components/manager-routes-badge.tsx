'use client';

export function ManagerRoutesBadge({
  routes,
}: {
  readonly routes: readonly { readonly ddd: string; readonly regionName: string }[];
}) {
  if (routes.length === 0) {
    return (
      <span className="text-amber-700 font-medium">
        Nenhum DDD vinculado (gerencie em &quot;Roteamento por DDD&quot;)
      </span>
    );
  }

  const region = routes[0]?.regionName ?? '';
  return (
    <div className="flex flex-wrap items-center gap-1">
      {region && <span className="text-gray-800">{region}:</span>}
      {routes.map((route) => (
        <span
          key={route.ddd}
          className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-800"
        >
          DDD {route.ddd}
        </span>
      ))}
    </div>
  );
}
