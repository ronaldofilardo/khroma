/** Grade de KPIs da carteira regional do gestor (integradores, cobrança e equipe). */
export function GestorKpiGrid({
  totalIntegrators,
  asaasCount,
  ownPaymentCount,
  teamCount,
}: {
  readonly totalIntegrators: number;
  readonly asaasCount: number;
  readonly ownPaymentCount: number;
  readonly teamCount: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Integradores na Carteira
        </div>
        <div className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">
          {totalIntegrators}
        </div>
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">Empresas ativas vinculadas</div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Modalidade de Cobrança
        </div>
        <div className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">{asaasCount} Asaas</div>
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
          {ownPaymentCount} com cobrança própria
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          Equipe Interna
        </div>
        <div className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">
          {teamCount}
        </div>
        <div className="mt-1 text-xs text-[var(--color-text-secondary)]">
          Coordenadores cadastrados
        </div>
      </div>
    </div>
  );
}
