'use client';

import { useActionState, useEffect, type FC } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { renameEquipmentKitAction } from '@/app/painel/consumidores/kit-rename-action';
import { ModalBase } from './ModalBase';
import { INPUT_CLASS } from '../constants';

interface RenameKitModalProps {
  readonly kit: { readonly id: string; readonly name: string } | null;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export const RenameKitModal: FC<RenameKitModalProps> = (props) => {
  if (!props.isOpen || props.kit === null) return null;
  return <RenameKitModalContent {...props} kit={props.kit} />;
};

const RenameKitModalContent: FC<RenameKitModalProps & { readonly kit: { readonly id: string; readonly name: string } }> = ({
  kit, isOpen, onClose,
}) => {
  const [state, formAction, pending] = useActionState(renameEquipmentKitAction, initialFormState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  return (
    <ModalBase isOpen={isOpen} onClose={() => !pending && onClose()} title="Renomear Kit" size="sm">
      <form action={formAction} className="flex flex-col gap-3">
        <input type="hidden" name="kitId" value={kit.id} />
        <div>
          <Label htmlFor={`rename-kit-${kit.id}`}>Nome do kit</Label>
          <input
            id={`rename-kit-${kit.id}`}
            name="name"
            required
            minLength={2}
            maxLength={160}
            defaultValue={kit.name}
            disabled={pending}
            className={INPUT_CLASS}
          />
        </div>
        <FormFeedback ok={state.ok} message={state.message} />
        <div className="flex justify-end gap-2 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>Cancelar</Button>
          <Button type="submit" disabled={pending} className="bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]">
            {pending ? 'Salvando…' : 'Salvar nome'}
          </Button>
        </div>
      </form>
    </ModalBase>
  );
};
