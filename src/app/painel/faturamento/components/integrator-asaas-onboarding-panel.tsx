'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Badge } from '@/design-system/primitives/badge';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { IntegratorAsaasAccountSummary } from '@/modules/billing/server/integrator-asaas-account-service';
import { connectIntegratorAsaasOnboardingAction } from '@/app/painel/faturamento/integrator-asaas-onboarding-actions';
import { IntegratorAsaasOnboardingBar } from './integrator-asaas-onboarding-bar';
import { Heading } from '@/design-system/typography/heading';

const STATUS_LABEL: Readonly<Record<string, string>> = {
  CONNECTED: 'Conectado',
  INVALID_KEY: 'Chave inválida',
  ACCOUNT_PENDING: 'Conta em análise',
  WEBHOOK_ERROR: 'Erro no webhook',
  DISCONNECTED: 'Desconectado',
};

export function IntegratorAsaasOnboardingPanel({
  integratorId,
  account,
  canSelectSandbox,
}: {
  readonly integratorId: string;
  readonly account: IntegratorAsaasAccountSummary;
  readonly canSelectSandbox: boolean;
}) {
  const [connectState, connectAction, connecting] = useActionState(
    connectIntegratorAsaasOnboardingAction,
    initialFormState,
  );
  if (!account.usesAsaas) {
    return (
      <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-xs text-[var(--text-secondary)]">
        O uso do Asaas não está habilitado no cadastro deste integrador. Habilite em <strong>Meus Integradores</strong> para liberar a conexão.
      </section>
    );
  }
  const badgeTone =
    account.status === 'CONNECTED' ? 'success' : account.status === 'DISCONNECTED' ? 'neutral' : 'danger';

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Heading as="h2" variant="card">Onboarding assistido — Asaas do integrador</Heading>
          <p className="text-[var(--text-secondary)]">
            A chave fica criptografada no banco e nunca é exibida novamente após salva.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {account.environment === 'SANDBOX' && <Badge tone="warning">SANDBOX</Badge>}
          <Badge tone={badgeTone}>{STATUS_LABEL[account.status] ?? account.status}</Badge>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--text-muted)]">
        <span>Chave: <strong>{account.apiKeyLast4 ? `••••${account.apiKeyLast4}` : 'Nenhuma'}</strong></span>
        <span>Webhook: <strong>{account.webhookConfigured ? 'Ativo' : 'Pendente'}</strong></span>
        {account.lastTestConfirmedAt && (
          <span>Teste Pix confirmado: <strong>{new Date(account.lastTestConfirmedAt).toLocaleString('pt-BR')}</strong></span>
        )}
      </div>

      <form action={connectAction} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <input type="hidden" name="integratorOrganizationId" value={integratorId} />
        <label className="flex flex-1 flex-col gap-1">
          <span className="font-medium">Chave de API do Asaas</span>
          <input
            type="password" name="apiKey" required autoComplete="off" placeholder="Cole a chave $aact_..."
            className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-xs"
          />
        </label>
        {canSelectSandbox && (
          <label className="flex flex-col gap-1">
            <span className="font-medium">Ambiente</span>
            <select
              name="environment" defaultValue={account.environment}
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 py-2 text-xs"
            >
              <option value="PRODUCTION">Produção</option>
              <option value="SANDBOX">Sandbox (teste)</option>
            </select>
          </label>
        )}
        <Button type="submit" size="sm" disabled={connecting}>
          {connecting ? 'Validando…' : 'Salvar e configurar webhook'}
        </Button>
      </form>
      <FormFeedback ok={connectState.ok} message={connectState.message} />
      {account.status === 'CONNECTED' && <IntegratorAsaasOnboardingBar integratorId={integratorId} />}
    </section>
  );
}
