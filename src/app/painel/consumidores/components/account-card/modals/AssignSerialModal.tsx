'use client';

import { useActionState, useEffect, type FC } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { assignSerialAction } from '@/app/painel/consumidores/equipment-asset-actions';
import { ModalBase } from './ModalBase';
import { INPUT_CLASS } from '../constants';

interface AssignSerialModalProps {
  readonly asset: AccountDto['items'][number] | null;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export const AssignSerialModal: FC<AssignSerialModalProps> = (props) => {
  if (!props.isOpen) return null;
  return <AssignSerialModalContent {...props} />;
};

const AssignSerialModalContent: FC<AssignSerialModalProps> = ({ asset, isOpen, onClose }) => {
  const [state, formAction, pending] = useActionState(assignSerialAction, initialFormState);
  const availableSerials = asset?.availableSerials ?? [];

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  if (!asset) return null;

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title="Associar S/N do estoque"
      description={`Escolha o número de série consignado para "${asset.description}".`}
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="itemId" value={asset.id} />

        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-2.5 text-xs">
          <span className="font-semibold text-[var(--text-primary)]">{asset.productLabel}</span>
          <span className="ml-2 text-[var(--text-secondary)]">
            {availableSerials.length} S/N disponível(is) no estoque consignado
          </span>
        </div>

        <div>
          <Label htmlFor={`assign-sn-${asset.id}`}>Número de série (S/N)</Label>
          <select
            id={`assign-sn-${asset.id}`}
            name="serialNumber"
            required
            disabled={pending || availableSerials.length === 0}
            defaultValue=""
            className={`${INPUT_CLASS} font-mono`}
          >
            <option value="" disabled>
              {availableSerials.length === 0 ? 'Sem S/N disponível' : 'Selecione um número de série'}
            </option>
            {availableSerials.map((record) => (
              <option key={record.serialNumber} value={record.serialNumber}>
                {record.serialNumber}
                {record.batchCode ? ` — Lote ${record.batchCode}` : ''}
              </option>
            ))}
          </select>
          <FieldError message={state.fieldErrors?.['serialNumber']?.[0]} />
          {availableSerials.length === 0 && (
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Nenhum equipamento deste modelo no seu estoque. Use “Solicitar remessa” para pedir ao
              gestor/suporte.
            </p>
          )}
        </div>

        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending || availableSerials.length === 0} className="bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]">
            {pending ? 'Vinculando…' : 'Vincular S/N'}
          </Button>
        </div>
      </form>
    </ModalBase>
  );
};
