'use client';

import type { FC } from 'react';
import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '../constants';

interface NonKhromaEquipmentFieldsProps {
  readonly accountId: string;
  readonly disabled?: boolean;
  readonly fieldErrors?: Readonly<Record<string, readonly string[]>>;
}

export const NonKhromaEquipmentFields: FC<NonKhromaEquipmentFieldsProps> = ({
  accountId,
  disabled = false,
  fieldErrors,
}) => {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`nonk-name-${accountId}`}>Nome / Modelo do Equipamento</Label>
          <input
            id={`nonk-name-${accountId}`}
            name="name"
            required
            placeholder="Ex: Leitor Facial FaceEntry 5000"
            disabled={disabled}
            className={INPUT_CLASS}
          />
          <FieldError message={fieldErrors?.['name']?.[0]} />
        </div>

        <div>
          <Label htmlFor={`nonk-manuf-${accountId}`}>Fabricante / Marca</Label>
          <input
            id={`nonk-manuf-${accountId}`}
            name="manufacturer"
            required
            placeholder="Ex: Control iD, Intelbras, Hikvision"
            disabled={disabled}
            className={INPUT_CLASS}
          />
          <FieldError message={fieldErrors?.['manufacturer']?.[0]} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor={`nonk-code-${accountId}`}>
            Código / Referência (Opcional)
          </Label>
          <input
            id={`nonk-code-${accountId}`}
            name="suggestedCode"
            placeholder="Ex: EXT-ID-FACE5K"
            disabled={disabled}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <Label htmlFor={`nonk-sn-${accountId}`}>Número de Série (S/N)</Label>
          <input
            id={`nonk-sn-${accountId}`}
            name="serialNumber"
            placeholder="Ex: SN-INTELBRAS-99214"
            disabled={disabled}
            className={INPUT_CLASS}
          />
          <FieldError message={fieldErrors?.['serialNumber']?.[0]} />
        </div>

        <div>
          <Label htmlFor={`nonk-loc-${accountId}`}>Local de Instalação</Label>
          <input
            id={`nonk-loc-${accountId}`}
            name="installationLocation"
            required
            placeholder="Ex: Guarita Social — Bloco 1"
            disabled={disabled}
            className={INPUT_CLASS}
          />
          <FieldError message={fieldErrors?.['installationLocation']?.[0]} />
        </div>
      </div>
    </>
  );
};
