type ListPageSkeletonProps = {
  readonly label?: string;
  readonly showTabs?: boolean;
  readonly rowCount?: number;
};

export function ListPageSkeleton({
  label = 'Carregando listagem',
  showTabs = false,
  rowCount = 6,
}: ListPageSkeletonProps) {
  const slots = Array.from({ length: rowCount }, (_, index) => index);

  return (
    <div role="status" aria-label={label} aria-busy="true" className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="h-7 w-60 animate-pulse rounded-lg bg-[var(--surface-inset)]" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-md bg-[var(--surface-subtle)]" />
      </div>

      {showTabs ? (
        <div className="flex flex-wrap gap-2">
          <div className="h-9 w-40 animate-pulse rounded-md bg-[var(--surface-subtle)]" />
          <div className="h-9 w-44 animate-pulse rounded-md bg-[var(--surface-subtle)]" />
        </div>
      ) : null}

      <div className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
        <div className="h-9 w-full animate-pulse rounded-md bg-[var(--surface-subtle)]" />
        {slots.map((slot) => (
          <div
            key={slot}
            className="h-12 w-full animate-pulse rounded-md bg-[var(--surface-subtle)]"
          />
        ))}
      </div>
    </div>
  );
}
