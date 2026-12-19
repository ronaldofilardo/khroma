'use client';

import { useActionState } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { initialFormState } from '@/lib/form-state';
import type { GeolocationPolicyValues } from '@/modules/locations/domain/location-types';
import { updateGeolocationPolicyAction } from '../actions/geolocation-policy-action';

const POLICY_FIELDS: ReadonlyArray<{
  readonly name: keyof GeolocationPolicyValues;
  readonly label: string;
  readonly hint: string;
  readonly min: number;
  readonly max: number;
}> = [
  { name: 'maxRegisterAccuracyMeters', label: 'Precisão máxima no registro (m)', hint: 'Padrão: 30m (acima disso exige ponto interno + QR)', min: 5, max: 200 },
  { name: 'defaultPointRadiusMeters', label: 'Raio padrão do local (m)', hint: 'Padrão: 50m (tolerância = raio + precisão)', min: 5, max: 500 },
  { name: 'maxPointRadiusMeters', label: 'Raio máximo permitido (m)', hint: 'Padrão: 500m (teto configurável para áreas grandes)', min: 10, max: 5000 },
  { name: 'largeRadiusWarningMeters', label: 'Alerta de raio amplo (m)', hint: 'Padrão: 200m (sinaliza auditoria do SUPORTE)', min: 10, max: 5000 },
  { name: 'pendingLocationSlaHours', label: 'SLA de pendência de localização (h)', hint: 'Padrão: 48h após confirmação de pagamento', min: 1, max: 720 },
  { name: 'offlineQueueMaxHours', label: 'Validade da fila offline (h)', hint: 'Padrão: 48h para envio após reconexão', min: 1, max: 168 },
];

export function GeolocationPolicySection({ policy }: { readonly policy: GeolocationPolicyValues }) {
  const [state, formAction, pending] = useActionState(updateGeolocationPolicyAction, initialFormState);

  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5">
      <div>
        <Heading as="h2" variant="h3">Parâmetros de Geolocalização</Heading>
        <Text tone="secondary" className="mt-1 text-xs">
          Limites aplicados ao check-in sob demanda (clique) entre instalação e ativação da licença.
        </Text>
      </div>
      <form action={formAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {POLICY_FIELDS.map((field) => (
          <label key={field.name} className="flex flex-col gap-1 text-xs font-medium text-[var(--text-primary)]">
            <span>{field.label}</span>
            <input
              type="number"
              name={field.name}
              min={field.min}
              max={field.max}
              defaultValue={policy[field.name]}
              required
              className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-inset)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <span className="text-[11px] font-normal text-[var(--text-muted)]">{field.hint}</span>
          </label>
        ))}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? 'Salvando…' : 'Salvar política'}
          </Button>
          <FormFeedback ok={state.ok} message={state.message} />
        </div>
      </form>
    </section>
  );
}
