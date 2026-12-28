'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { TestChargeActionState } from '@/app/painel/financeiro/integrator-asaas-account-actions';
import {
  createOnboardingTestChargeAction,
  disconnectIntegratorAsaasOnboardingAction,
} from '@/app/painel/faturamento/integrator-asaas-onboarding-actions';

const initialTestState: TestChargeActionState = { ok: false, message: '', invoiceUrl: null };

export function IntegratorAsaasOnboardingBar({
  integratorId,
}: {
  readonly integratorId: string;
}) {
  const [disconnectState, disconnectAction, disconnecting] = useActionState(
    disconnectIntegratorAsaasOnboardingAction,
    initialFormState,
  );
  const [testState, testAction, testing] = useActionState(
    createOnboardingTestChargeAction,
    initialTestState,
  );

  return (
    <div className="mt-3 border-t border-[var(--color-border-subtle)] pt-3">
      <div className="flex flex-wrap gap-2">
        <form action={testAction}>
          <input type="hidden" name="integratorOrganizationId" value={integratorId} />
          <Button type="submit" size="sm" variant="outline" disabled={testing}>
            {testing ? 'Gerando Pix…' : 'Gerar teste Pix R$ 5,00'}
          </Button>
        </form>
        <form action={disconnectAction}>
          <input type="hidden" name="integratorOrganizationId" value={integratorId} />
          <Button type="submit" size="sm" variant="outline" disabled={disconnecting}>
            {disconnecting ? 'Desconectando…' : 'Desconectar'}
          </Button>
        </form>
      </div>
      <FormFeedback ok={testState.ok} message={testState.message} />
      {testState.invoiceUrl && (
        <a
          href={testState.invoiceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block font-semibold text-[var(--accent-brand-text)] underline"
        >
          Abrir Pix teste (R$ 5,00)
        </a>
      )}
      <FormFeedback ok={disconnectState.ok} message={disconnectState.message} />
    </div>
  );
}
