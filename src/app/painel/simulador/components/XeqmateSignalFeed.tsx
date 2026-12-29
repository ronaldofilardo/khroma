import type { XeqmateSignalEnvelope } from '@/modules/equipment/domain/xeqmate-envelope-types';

export type XeqmateFeedEntry = {
  readonly id: string;
  readonly eventType: string;
  readonly status: string;
  readonly createdAt: string;
  readonly envelope: XeqmateSignalEnvelope | null;
};

type Props = {
  readonly signals: readonly XeqmateFeedEntry[];
};

const TRIGGER_LABEL: Record<string, string> = {
  LICENSE_ACTIVATED: 'Ativar Licença (1ª Licença)',
  CLOSING_SETTLED: 'Quitação de Fechamento (Total)',
  CLOSING_PARTIAL_SETTLED: 'Quitação de Fechamento (Parcial)',
  COMODATO_PAID: 'Parcela de Comodato Paga',
  ACCESS_BLOCKED: 'Bloqueio por Inadimplência',
  ACCESS_RELEASED: 'Liberação de Bloqueio',
  SERVICE_REVOKED: 'Estorno / Revogação',
  MANUALLY_DISABLED: 'Desligamento Manual',
  VERIFY_POLL: 'Consulta Pull (API)',
  SANDBOX_SIMULATION: 'Simulação Sandbox',
  SUPPORT_SIMULATED_RELEASE: 'Liberação Simulada (SUPORTE)',
  SUPPORT_SIMULATED_CUT: 'Corte Simulado (SUPORTE)',
  PROCESSOR_SIMULATED_RELEASE: 'Liberação Manual (Processador)',
  PROCESSOR_SIMULATED_CUT: 'Corte Manual (Processador)',
};

export function XeqmateSignalFeed({ signals }: Props) {
  if (signals.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-text-secondary)]">
        Nenhum sinal enviado à XEQMATE ainda. Clique em <strong>Ativar Licença</strong> no Faturamento, quite um fechamento ou bloqueie/desligue um ativo para ver o pulso real aqui.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)]">
      <div className="border-b border-[var(--color-border-subtle)] p-4 text-sm font-bold text-[var(--color-text-primary)]">
        Receptor Lógico XEQMATE — Sinais Emitidos pelo CRM ({signals.length})
      </div>
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]">
          <tr>
            <th className="p-3">Emitido em</th>
            <th className="p-3">Gatilho no CRM</th>
            <th className="p-3">Produto / Serviço</th>
            <th className="p-3">Origem</th>
            <th className="p-3">Decisão App XEQMATE</th>
            <th className="p-3">Assinatura</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border-subtle)]">
          {signals.map((entry) => {
            const env = entry.envelope;
            const authorized = Boolean(env?.entitlement.authorized);
            return (
              <tr key={entry.id} className="hover:bg-[var(--color-surface-subtle)]">
                <td className="p-3 font-mono text-[var(--color-text-secondary)]">{new Date(entry.createdAt).toLocaleString('pt-BR')}</td>
                <td className="p-3 font-medium text-[var(--color-text-primary)]">{env ? (TRIGGER_LABEL[env.trigger] ?? env.trigger) : entry.eventType}</td>
                <td className="p-3 font-mono text-[var(--color-text-primary)]">{env?.target.productCode ?? '—'} / {env?.target.serviceCode ?? '—'}</td>
                <td className="p-3 text-[var(--color-text-secondary)]">{env?.target.hardwareOrigin === 'THIRD_PARTY' ? 'Terceiro' : 'Khroma'}</td>
                <td className="p-3">
                  <span className={`rounded px-2 py-0.5 font-semibold ${authorized ? 'bg-[var(--status-active-surface)] text-[var(--status-active-text)]' : 'bg-[var(--status-danger-surface)] text-[var(--status-danger-text)]'}`}>
                    {authorized ? 'Imagens Liberadas' : 'Feed Cortado'}
                  </span>
                </td>
                <td className="p-3 font-mono text-xs text-[var(--color-text-secondary)]">
                  {env?.signatureMode === 'HMAC_SHA256' ? 'HMAC-SHA256' : 'Simulada (Dev)'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
