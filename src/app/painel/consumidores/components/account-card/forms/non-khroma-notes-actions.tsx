'use client';

import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';

/** Confirmação de requisito técnico mínimo, feedback e ações. */
export function NonKhromaNotesActions({
  disabled,
  pending,
  technicalConfirmed,
  onTechnicalConfirmedChange,
  technicalError,
  state,
  onCancel,
}: {
  readonly disabled: boolean;
  readonly pending: boolean;
  readonly technicalConfirmed: boolean;
  readonly onTechnicalConfirmedChange: (checked: boolean) => void;
  readonly technicalError?: string;
  readonly state: FormState;
  readonly onCancel: () => void;
}) {
  return (
    <>
      <div className="rounded-lg border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3 text-xs text-[var(--status-pending-text)]">
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            name="technicalRequirementConfirmed"
            checked={technicalConfirmed}
            disabled={disabled || pending}
            onChange={(event) => onTechnicalConfirmedChange(event.target.checked)}
            className="mt-0.5 rounded border-[var(--border-default)] accent-[var(--status-pending-text)]"
          />
          <span>
            Confirmo que o equipamento Não Khroma atende à condição técnica obrigatória:{' '}
            <strong>câmera IP com 2MP (1080p) com lente de, no mínimo, 2,8mm</strong>.
          </span>
        </label>
        <FieldError message={technicalError} />
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
        <Button type="button" variant="outline" onClick={onCancel} disabled={disabled || pending}>
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={disabled || pending || !technicalConfirmed}
          className="bg-[var(--status-pending-text)] hover:bg-[var(--status-pending-text)] text-[var(--text-inverse)]"
        >
          {pending ? 'Vinculando…' : 'Vincular Equipamento e Serviços'}
        </Button>
      </div>
    </>
  );
}
