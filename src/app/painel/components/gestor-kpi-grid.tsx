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
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="text-xs font-medium text-[var(--text-muted)]">Integradores na carteira</div>
        <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {totalIntegrators}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">Empresas ativas vinculadas</div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="text-xs font-medium text-[var(--text-muted)]">Modalidade de cobrança</div>
        <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {asaasCount} Asaas
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          {ownPaymentCount} com cobrança própria
        </div>
      </div>

      <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
        <div className="text-xs font-medium text-[var(--text-muted)]">Equipe interna</div>
        <div className="mt-2 text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
          {teamCount}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">Coordenadores cadastrados</div>
      </div>
    </div>
  );
}
