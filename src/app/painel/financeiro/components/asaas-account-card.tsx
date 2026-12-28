'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { Badge } from '@/design-system/primitives/badge';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { IntegratorAsaasAccountSummary } from '@/modules/billing/server/integrator-asaas-account-service';
import {
  connectIntegratorAsaasAction,
  createIntegratorAsaasTestChargeAction,
  disconnectIntegratorAsaasAction,
  type TestChargeActionState,
} from '@/app/painel/financeiro/integrator-asaas-account-actions';
import { Heading } from '@/design-system/typography/heading';

const STATUS_BADGE: Readonly<Record<string, { readonly label: string; readonly tone: 'success' | 'danger' | 'warning' | 'neutral' }>> = {
  CONNECTED: { label: 'Conectado', tone: 'success' },
  INVALID_KEY: { label: 'Chave inválida', tone: 'danger' },
  ACCOUNT_PENDING: { label: 'Conta em análise', tone: 'warning' },
  WEBHOOK_ERROR: { label: 'Erro no webhook', tone: 'danger' },
  DISCONNECTED: { label: 'Desconectado', tone: 'neutral' },
};

const initialTestState: TestChargeActionState = { ok: false, message: '', invoiceUrl: null };

export function AsaasAccountCard({ account }: { readonly account: IntegratorAsaasAccountSummary }) {
  const [connectState, connectAction, connecting] = useActionState(connectIntegratorAsaasAction, initialFormState);
  const [disconnectState, disconnectAction, disconnecting] = useActionState(disconnectIntegratorAsaasAction, initialFormState);
  const [testState, testAction, testing] = useActionState(createIntegratorAsaasTestChargeAction, initialTestState);
  const badge = STATUS_BADGE[account.status] ?? { label: account.status, tone: 'neutral' as const };

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Heading as="h3" variant="card">Sua conta Asaas (recebimento direto)</Heading>
          <p className="text-[var(--text-secondary)]">
            Os pagamentos dos seus clientes caem 100% na sua conta Asaas. O recebedor exibido será sempre a sua empresa.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {account.environment === 'SANDBOX' && <Badge tone="warning">SANDBOX</Badge>}
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>
      </div>

      <ol className="mt-3 list-decimal space-y-1 pl-4 text-[var(--text-secondary)]">
        <li>Acesse sua conta no Asaas → <strong>Integrações → Chaves de API</strong> e gere uma chave.</li>
        <li>Copie a chave completa e cole abaixo. O sistema configura o aviso automático (webhook) sozinho.</li>
        <li>Se desejar, clique em <strong>Testar conexão (Pix R$ 5,00)</strong> e pague de outra conta para confirmar o recebimento.</li>
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
        <span>Chave salva: <strong>{account.apiKeyLast4 ? `••••${account.apiKeyLast4}` : 'Nenhuma'}</strong></span>
        <span>Webhook: <strong>{account.webhookConfigured ? 'Ativo' : 'Pendente'}</strong></span>
        {account.lastTestConfirmedAt && (
          <span>Teste Pix confirmado em <strong>{new Date(account.lastTestConfirmedAt).toLocaleString('pt-BR')}</strong></span>
        )}
      </div>

      <form action={connectAction} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1">
          <span className="font-medium text-[var(--text-primary)]">Chave de API do Asaas</span>
          <input
            type="password" name="apiKey" required autoComplete="off" placeholder="Cole sua chave $aact_..."
            className="rounded-[var(--radius-sm)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-xs"
          />
        </label>
        <Button type="submit" size="sm" disabled={connecting}>
          {connecting ? 'Validando…' : account.status === 'CONNECTED' ? 'Atualizar chave' : 'Conectar Asaas'}
        </Button>
      </form>
      <FormFeedback ok={connectState.ok} message={connectState.message} />

      {account.status === 'CONNECTED' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--color-border-subtle)] pt-3">
          <form action={testAction}>
            <Button type="submit" size="sm" variant="outline" disabled={testing}>
              {testing ? 'Gerando Pix…' : 'Testar conexão (Pix R$ 5,00)'}
            </Button>
          </form>
          <form action={disconnectAction}>
            <Button type="submit" size="sm" variant="outline" disabled={disconnecting}>
              {disconnecting ? 'Desconectando…' : 'Desconectar'}
            </Button>
          </form>
        </div>
      )}
      <FormFeedback ok={testState.ok} message={testState.message} />
      {testState.invoiceUrl && (
        <a
          href={testState.invoiceUrl} target="_blank" rel="noreferrer"
          className="mt-2 inline-block font-semibold text-[var(--accent-brand-text)] underline"
        >
          Abrir link do Pix de teste (R$ 5,00) — pague de outra conta bancária
        </a>
      )}
      <FormFeedback ok={disconnectState.ok} message={disconnectState.message} />
    </section>
  );
}
