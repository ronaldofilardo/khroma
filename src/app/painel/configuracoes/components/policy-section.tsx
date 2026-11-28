'use client';

import { useActionState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { createDelinquencyPolicyAction } from '@/app/painel/configuracoes/actions/policy-actions';
import { initialFormState } from '@/lib/form-state';
import type { PolicyDto } from '@/app/painel/configuracoes/dto';

const INPUT_CLASS = 'w-full rounded border px-3 py-1.5 text-sm';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function PolicyCreateForm() {
  const [state, formAction, pending] = useActionState(
    createDelinquencyPolicyAction,
    initialFormState,
  );
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-3 border-t pt-4">
      <Heading as="h3" variant="h3" className="text-base font-semibold">
        + Nova Versão da Política de Inadimplência
      </Heading>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="pol-block">Dias até o bloqueio</Label>
          <input
            id="pol-block"
            name="blockAfterDays"
            required
            inputMode="numeric"
            placeholder="Ex: 5"
            defaultValue={values?.['blockAfterDays']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['blockAfterDays']?.[0]} />
        </div>

        <div>
          <Label htmlFor="pol-tolerance">Dias de tolerância</Label>
          <input
            id="pol-tolerance"
            name="toleranceDays"
            required
            inputMode="numeric"
            placeholder="Ex: 3"
            defaultValue={values?.['toleranceDays']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['toleranceDays']?.[0]} />
        </div>

        <div>
          <Label htmlFor="pol-validFrom">Vigência a partir de</Label>
          <input
            id="pol-validFrom"
            name="validFrom"
            type="date"
            required
            defaultValue={values?.['validFrom']}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['validFrom']?.[0]} />
        </div>
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <Button type="submit" size="sm" disabled={pending} className="self-start">
        {pending ? 'Versionando…' : 'Criar Nova Versão'}
      </Button>
    </form>
  );
}

export function PolicySection({ policies }: { readonly policies: readonly PolicyDto[] }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] p-[var(--space-5)]">
      <Heading as="h2" variant="h3" className="mb-1">
        Parâmetros de Inadimplência
      </Heading>
      <Text tone="secondary" className="mb-4">
        Dias de tolerância e de bloqueio calibrados pelo SUPORTE. Cada alteração gera uma nova
        versão com vigência — o histórico permanece.
      </Text>

      <div className="mb-6 flex flex-col gap-3">
        {policies.length === 0 ? (
          <Text tone="muted">Nenhuma política cadastrada ainda.</Text>
        ) : (
          policies.map((policy) => (
            <div
              key={policy.id}
              className="rounded border border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-3 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">
                  Versão {policy.version} — bloqueio após {policy.blockAfterDays} dia(s) ·
                  tolerância de {policy.toleranceDays} dia(s)
                </span>
                <span
                  className={
                    policy.vigent
                      ? 'rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-800'
                      : 'rounded bg-gray-200 px-1.5 py-0.5 text-xs text-gray-700'
                  }
                >
                  {policy.vigent ? 'Vigente' : 'Substituída'}
                </span>
              </div>
              <div className="mt-1 text-xs text-gray-600">
                Vigência: {formatDate(policy.validFrom)} →{' '}
                {policy.validTo === null ? 'aberta' : formatDate(policy.validTo)}
              </div>
            </div>
          ))
        )}
      </div>

      <PolicyCreateForm />
    </div>
  );
}
