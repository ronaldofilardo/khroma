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
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Gestores (Masters)
        </div>
        <div className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">
          {managersCount}
        </div>
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
          {distributorsCount} com flag Distribuidor ativo
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Integradores Totais
        </div>
        <div className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">
          {totalIntegrators}
        </div>
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
          {asaasIntegratorsCount} Via Asaas • {ownPaymentIntegratorsCount} Próprio
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Taxa Operacional
        </div>
        <div className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">R$ 2,00</div>
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
          Split fixo e imutável 100% SUPORTE por transação
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Custódia Direta
        </div>
        <div className={`mt-2 text-3xl font-extrabold ${unassignedCount > 0 ? 'text-[var(--status-pending-text)]' : 'text-[var(--color-text-primary)]'}`}>{unassignedCount}</div>
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
          Integradores aguardando Gestor
        </div>
      </div>
    </div>
  );
}
