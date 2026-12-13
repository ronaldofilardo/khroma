'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '@/design-system/tokens/input';

const RESPONSIBLE_FIELDS = [
  { id: 'conta-resp-name', name: 'responsibleName', label: 'Nome do Responsável', placeholder: 'Nome completo', type: 'text' },
  { id: 'conta-resp-cpf', name: 'responsibleCpf', label: 'CPF do Responsável', placeholder: '000.000.000-00', type: 'text', maxLength: 14, mono: true },
  { id: 'conta-resp-role', name: 'responsibleRole', label: 'Cargo na Empresa', placeholder: 'Ex: Síndico, Gerente, Diretor', type: 'text' },
  { id: 'conta-resp-phone', name: 'responsiblePhone', label: 'Telefone do Responsável', placeholder: '(11) 99999-9999', type: 'text' },
  { id: 'conta-resp-email', name: 'responsibleEmail', label: 'E-mail do Responsável', placeholder: 'responsavel@empresa.com.br', type: 'email', fullWidth: true },
] as const;

/** Dados do responsável legal/operacional (exigido quando Pessoa Jurídica / CNPJ). */
export function ConsumerResponsibleFields({
  state,
  visible,
}: {
  readonly state: FormState;
  readonly visible: boolean;
}) {
  if (!visible) return null;
  const values = state.values;

  return (
    <div className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-3.5 flex flex-col gap-3">
      <div className="flex items-center justify-between border-b border-[var(--status-info-border)] pb-1.5">
        <span className="text-xs font-bold text-[var(--status-info-text)] uppercase tracking-wider">
          🏢 Dados do Responsável pela Empresa (Pessoa Jurídica)
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {RESPONSIBLE_FIELDS.map((field) => (
          <div key={field.name} className={'fullWidth' in field && field.fullWidth ? 'sm:col-span-2' : undefined}>
            <Label htmlFor={field.id}>{field.label}</Label>
            <input
              id={field.id}
              name={field.name}
              type={field.type}
              required
              maxLength={'maxLength' in field ? field.maxLength : undefined}
              placeholder={field.placeholder}
              defaultValue={values?.[field.name]}
              className={'mono' in field && field.mono ? `${INPUT_CLASS} font-mono` : INPUT_CLASS}
            />
            <FieldError message={state.fieldErrors?.[field.name]?.[0]} />
          </div>
        ))}
      </div>
    </div>
  );
}
