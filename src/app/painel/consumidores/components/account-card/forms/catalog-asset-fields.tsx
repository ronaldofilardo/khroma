'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import { ValidationPanel } from '../ValidationPanel';
import { INPUT_CLASS } from '../constants';
import type { ValidationResult } from './catalog-form-validation';

type SerialOption = { readonly serialNumber: string; readonly batchCode?: string | null; readonly bundleComponentSerials?: readonly string[] };

const formatSerialOptionLabel = (record: SerialOption): string =>
  `${record.serialNumber}${record.batchCode ? ` (Lote: ${record.batchCode})` : ''}${record.bundleComponentSerials?.length ? ` · Kit +${record.bundleComponentSerials.length} câm.: ${record.bundleComponentSerials.join(', ')}` : ''}`;

/** Identificação/local do ativo, número de série e painel de validação. */
export function CatalogAssetFields({
  accountId, descriptionInput, onDescriptionChange, serialNumberInput, onSerialNumberChange,
  isHardware, availableSerials, disabled, fieldErrors, validation,
}: {
  readonly accountId: string; readonly descriptionInput: string; readonly onDescriptionChange: (value: string) => void;
  readonly serialNumberInput: string; readonly onSerialNumberChange: (value: string) => void; readonly isHardware: boolean;
  readonly availableSerials: readonly SerialOption[]; readonly disabled: boolean;
  readonly fieldErrors: FormState['fieldErrors']; readonly validation: ValidationResult;
}) {
  return (
    <>
      {isHardware && serialNumberInput.trim().length > 0 && (
        <div className="rounded-md border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-3 py-2 text-xs text-[var(--status-info-text)]">
          Serial <strong className="font-mono">{serialNumberInput.trim()}</strong> pronto para vínculo. Confira a identificação abaixo e confirme — após vincular, o registro de localização será liberado.
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`modal-asset-desc-${accountId}`}>Identificação / Local do Ativo</Label>
          <input
            id={`modal-asset-desc-${accountId}`}
            name="description"
            required
            value={descriptionInput}
            onChange={(changeEvent) => onDescriptionChange(changeEvent.target.value)}
            placeholder="Ex: Portaria Principal — Totem 01"
            disabled={disabled}
            className={INPUT_CLASS}
          />
          <FieldError message={fieldErrors?.['description']?.[0]} />
        </div>

        <div>
          <Label htmlFor={`modal-asset-sn-${accountId}`}>
            Número de Série (S/N) {isHardware ? '(Obrigatório — Em Estoque)' : '(Opcional)'}
          </Label>
          {isHardware ? (
            availableSerials.length > 0 ? (
              <select
                id={`modal-asset-sn-${accountId}`}
                name="serialNumber"
                required
                value={serialNumberInput}
                onChange={(changeEvent) => onSerialNumberChange(changeEvent.target.value)}
                disabled={disabled}
                className={`${INPUT_CLASS} font-mono`}
              >
                <option value="">Selecione o S/N no seu estoque consignado...</option>
                {availableSerials.map((record) => (
                  <option key={record.serialNumber} value={record.serialNumber}>
                    {formatSerialOptionLabel(record)}
                  </option>
                ))}
              </select>
            ) : (
              <div className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-2 text-xs text-[var(--status-pending-text)] font-semibold">
                Nenhum totem deste modelo em estoque consignado. Solicite ao Distribuidor.
              </div>
            )
          ) : (
            <input
              id={`modal-asset-sn-${accountId}`}
              name="serialNumber"
              value={serialNumberInput}
              onChange={(changeEvent) => onSerialNumberChange(changeEvent.target.value)}
              placeholder="Opcional para serviços"
              disabled={disabled}
              className={INPUT_CLASS}
            />
          )}
          <FieldError message={fieldErrors?.['serialNumber']?.[0]} />
        </div>
      </div>

      <ValidationPanel
        message={validation.message}
        tone={validation.tone}
        price={validation.price}
      />
    </>
  );
}
