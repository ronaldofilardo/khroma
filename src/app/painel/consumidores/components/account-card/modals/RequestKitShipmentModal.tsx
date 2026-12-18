'use client';

import { useActionState, useEffect, useState, type FC } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { AssetDto } from '@/app/painel/consumidores/dto';
import type { AccountCommercialTermsDto } from '@/app/painel/consumidores/margin-dto';
import { requestKitShipmentBatchAction } from '@/app/painel/consumidores/equipment-asset-actions';
import { CommercialTermsLockNotice } from './CommercialTermsLockNotice';
import { ModalBase } from './ModalBase';
import { INPUT_CLASS } from '../constants';

interface RequestKitShipmentModalProps {
  readonly kitName: string;
  readonly assets: readonly AssetDto[];
  readonly routing: { readonly targetName: string } | null;
  readonly dueDay?: number;
  readonly commercialTerms?: AccountCommercialTermsDto;
  readonly hasUnsavedTerms?: boolean;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export const RequestKitShipmentModal: FC<RequestKitShipmentModalProps> = (props) => {
  if (!props.isOpen || props.assets.length === 0) return null;
  return <RequestKitShipmentContent {...props} />;
};

const RequestKitShipmentContent: FC<RequestKitShipmentModalProps> = ({
  kitName, assets, routing, dueDay = 10, commercialTerms, hasUnsavedTerms = false, isOpen, onClose,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => assets.map((asset) => asset.id));
  const [state, formAction, pending] = useActionState(requestKitShipmentBatchAction, initialFormState);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  const toggleAsset = (assetId: string) => {
    setSelectedIds((prev) =>
      prev.includes(assetId) ? prev.filter((id) => id !== assetId) : [...prev, assetId],
    );
  };

  return (
    <ModalBase
      isOpen={isOpen}
      onClose={() => !pending && onClose()}
      title={`Solicitar equipamentos — ${kitName}`}
      description="Selecione os equipamentos do kit que deseja pedir ao seu Gestor/Suporte."
      size="lg"
    >
      <form action={formAction} className="flex flex-col gap-3 text-xs">
        <input type="hidden" name="itemIdsJson" value={JSON.stringify(selectedIds)} />
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-2.5">
          Destino: <strong>{routing?.targetName ?? 'Gestor Distribuidor ou Suporte Central'}</strong>
        </div>
        <CommercialTermsLockNotice dueDay={dueDay} commercialTerms={commercialTerms} hasUnsavedTerms={hasUnsavedTerms} />

        <div className="max-h-56 overflow-y-auto divide-y divide-[var(--border-subtle)] rounded border border-[var(--border-default)] p-2">
          {assets.map((asset) => (
            <label key={asset.id} className="flex cursor-pointer items-center gap-2.5 py-1.5 px-1 hover:bg-[var(--surface-inset)]">
              <input
                type="checkbox"
                checked={selectedIds.includes(asset.id)}
                disabled={pending}
                onChange={() => toggleAsset(asset.id)}
              />
              <span className="font-semibold text-[var(--text-primary)]">{asset.description}</span>
              <span className="text-[var(--text-muted)]">({asset.productLabel})</span>
            </label>
          ))}
        </div>

        <div>
          <Label htmlFor="kit-ship-notes">Observações (opcional)</Label>
          <textarea
            id="kit-ship-notes"
            name="notes"
            rows={2}
            disabled={pending}
            className={`${INPUT_CLASS} resize-none`}
            placeholder="Ex: Entregar junto para instalação na portaria"
          />
        </div>

        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>Cancelar</Button>
          <Button type="submit" disabled={pending || selectedIds.length === 0 || hasUnsavedTerms} className="bg-[var(--color-primary)] text-[var(--accent-brand-contrast)]">
            {pending ? 'Enviando…' : `Solicitar ${selectedIds.length} equipamento(s)`}
          </Button>
        </div>
      </form>
    </ModalBase>
  );
};
