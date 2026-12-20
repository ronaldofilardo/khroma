import type { IntegratorAsaasAccountSummary } from '@/modules/billing/server/integrator-asaas-account-service';

const ALERT_BY_STATUS: Readonly<Record<string, { readonly title: string; readonly detail: string }>> = {
  INVALID_KEY: {
    title: 'Chave Asaas inválida',
    detail: 'Sua chave de API foi recusada ou revogada no Asaas. Cole uma chave válida na aba "Cobranças aos Meus Clientes".',
  },
  ACCOUNT_PENDING: {
    title: 'Conta Asaas em análise',
    detail: 'Sua conta ainda não está liberada para emitir cobranças. Conclua a validação cadastral no painel do Asaas.',
  },
  WEBHOOK_ERROR: {
    title: 'Webhook Asaas com falha',
    detail: 'O recebimento automático de status foi interrompido. Reconecte a conta ou use o botão "Atualizar status".',
  },
  DISCONNECTED: {
    title: 'Asaas próprio não conectado',
    detail: 'Para gerar links de pagamento direto na sua conta Asaas, conecte sua chave na aba "Cobranças aos Meus Clientes".',
  },
};

export function AsaasHealthBanner({
  account,
}: {
  readonly account: IntegratorAsaasAccountSummary;
}) {
  const isSandbox = account.environment === 'SANDBOX';
  const issue = account.status !== 'CONNECTED' ? ALERT_BY_STATUS[account.status] : null;
  if (!isSandbox && !issue) return null;

  return (
    <div className="flex flex-col gap-2">
      {isSandbox && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-surface)] px-4 py-3 text-xs text-[var(--status-warning-text)]"
        >
          <strong>MODO TESTE — SANDBOX ATIVO:</strong> cobranças criadas neste ambiente são apenas para homologação e não geram taxa operacional.
        </div>
      )}
      {issue && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] px-4 py-3 text-xs text-[var(--status-danger-text)]"
        >
          <strong>{issue.title}:</strong> {issue.detail}
          {account.lastError ? <span className="mt-1 block opacity-90">{account.lastError}</span> : null}
        </div>
      )}
    </div>
  );
}
