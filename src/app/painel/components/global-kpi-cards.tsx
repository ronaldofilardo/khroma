export function GlobalKpiCards({
  managersCount,
  distributorsCount,
  totalIntegrators,
  asaasIntegratorsCount,
  ownPaymentIntegratorsCount,
  unassignedCount,
}: {
  readonly managersCount: number;
  readonly distributorsCount: number;
  readonly totalIntegrators: number;
  readonly asaasIntegratorsCount: number;
  readonly ownPaymentIntegratorsCount: number;
  readonly unassignedCount: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="text-xs font-medium text-[var(--text-muted)]">Gestores (Masters)</div>
        <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {managersCount}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          Empresas de gestão regional ativas
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="text-xs font-medium text-[var(--text-muted)]">Integradores totais</div>
        <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {totalIntegrators}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          {asaasIntegratorsCount} via Asaas, {ownPaymentIntegratorsCount} próprio
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="text-xs font-medium text-[var(--text-muted)]">Distribuidores</div>
        <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {distributorsCount}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          Gestores com distribuição ativa
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="text-xs font-medium text-[var(--text-muted)]">Custódia direta</div>
        <div
          className={`mt-2 text-3xl font-extrabold tabular-nums ${
            unassignedCount > 0 ? 'text-[var(--status-pending-text)]' : 'text-[var(--text-primary)]'
          }`}
        >
          {unassignedCount}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          Integradores aguardando Gestor
        </div>
      </div>
    </div>
  );
}
