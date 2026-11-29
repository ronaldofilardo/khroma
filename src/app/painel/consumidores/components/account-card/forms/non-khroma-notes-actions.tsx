'use client';

import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '../constants';

/** Especificação técnica, feedback do servidor e ações do pedido. */
export function NonKhromaNotesActions({
  accountId,
  disabled,
  pending,
  state,
  onCancel,
}: {
  readonly accountId: string;
  readonly disabled: boolean;
  readonly pending: boolean;
  readonly state: FormState;
  readonly onCancel: () => void;
}) {
  return (
    <>
      <div>
        <Label htmlFor={`nonk-desc-${accountId}`}>Especificação Técnica / Observações</Label>
        <textarea
          id={`nonk-desc-${accountId}`}
          name="description"
          rows={2}
          placeholder="Ex: Totem facial com relé acionador de porta e comunicação TCP/IP"
          disabled={disabled}
          className={INPUT_CLASS}
        />
      </div>

      <FormFeedback ok={state.ok} message={state.message} />

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={disabled || pending}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={disabled || pending}
          className="bg-amber-600 hover:bg-amber-700 text-white"
        >
          {pending
            ? 'Enviando ao Suporte…'
            : '📨 Enviar para Aprovação do Suporte'}
        </Button>
      </div>
    </>
  );
}
