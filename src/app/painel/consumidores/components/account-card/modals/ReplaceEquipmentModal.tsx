'use client';

import { useActionState, useEffect, useState, type FC } from 'react';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { replaceKitEquipmentAction } from '@/app/painel/consumidores/kit-actions';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { AssetRowProps } from '@/app/painel/consumidores/types/account-card-props';
import { KitEquipmentEditor } from '../forms/KitEquipmentEditor';
import {
  createEmptyKitEquipment,
  type KitEquipmentDraft,
} from '../forms/KitEquipmentDraft';
import { ModalBase } from './ModalBase';

interface ReplaceEquipmentModalProps {
  readonly accountId: string;
  readonly products: readonly ProductOptionDto[];
  readonly asset: AssetRowProps['asset'] | null;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export const ReplaceEquipmentModal: FC<ReplaceEquipmentModalProps> = (props) => {
  if (!props.isOpen || props.asset === null) return null;
  return <ReplaceEquipmentModalContent {...props} asset={props.asset} />;
};

function ReplaceEquipmentModalContent({
  accountId,
  products,
  asset,
  isOpen,
  onClose,
}: ReplaceEquipmentModalProps & { readonly asset: NonNullable<ReplaceEquipmentModalProps['asset']> }) {
  const [state, formAction, pending] = useActionState(
    replaceKitEquipmentAction,
    initialFormState,
  );
  const [replacement, setReplacement] = useState<KitEquipmentDraft>(() => {
    const empty = createEmptyKitEquipment();
    return { ...empty, description: `${asset.description} — substituto` };
  });

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title="Substituir equipamento"
      description={`O equipamento será desativado e o substituto ficará no mesmo kit. O histórico será mantido.`}
      size="lg"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="consumerAccountId" value={accountId} />
        <input type="hidden" name="oldItemId" value={asset.id} />
        <input type="hidden" name="replacement" value={JSON.stringify(replacement)} />

        <div className="rounded-md border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-sm">
          <strong>{asset.description}</strong>
          <div className="text-xs text-[var(--text-secondary)]">
            {asset.productLabel}{asset.serialNumber ? ` — S/N: ${asset.serialNumber}` : ''}
          </div>
          <p className="mt-1 text-[11px] text-[var(--status-active-text)]">
            Os serviços compatíveis já vinculados a este equipamento serão migrados automaticamente para o substituto.
          </p>
        </div>

        <KitEquipmentEditor
          id={`replacement-${asset.id}`}
          value={replacement}
          allowOutOfStock={false}
          showServicePicker={false}
          products={products}
          disabled={pending}
          removable={false}
          onChange={setReplacement}
          onRemove={() => undefined}
        />

        <FormFeedback ok={state.ok} message={state.message} />
        <div className="flex justify-end gap-3 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {pending ? 'Substituindo…' : 'Confirmar substituição'}
          </Button>
        </div>
      </form>
    </ModalBase>
  );
}
