'use client';

import { Label } from '@/design-system/typography/label';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { INPUT_CLASS } from '../constants';

/** Campos do membro de terceiros: nome, fabricante, S/N e local de instalação. */
export function ThirdPartyEquipmentFields({
  id,
  value,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly value: Extract<ComboEquipmentDraft, { kind: 'thirdParty' }>;
  readonly disabled: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Field
        id={`${id}-name`}
        label="Equipamento"
        value={value.name}
        disabled={disabled}
        onChange={(name) => onChange({ ...value, name })}
      />
      <Field
        id={`${id}-manufacturer`}
        label="Fabricante"
        value={value.manufacturer}
        disabled={disabled}
        onChange={(manufacturer) => onChange({ ...value, manufacturer })}
      />
      <Field
        id={`${id}-serial`}
        label="Número de série (opcional)"
        value={value.serialNumber}
        disabled={disabled}
        required={false}
        maxLength={100}
        onChange={(serialNumber) => onChange({ ...value, serialNumber })}
      />
      <Field
        id={`${id}-location`}
        label="Identificação / local"
        value={value.installationLocation}
        disabled={disabled}
        onChange={(installationLocation) => onChange({ ...value, installationLocation })}
      />
      <p className="text-[11px] text-amber-300 sm:col-span-2">
        Aguardará homologação. Sem cobrança até aprovação, preço vigente e ativação.
      </p>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  disabled,
  required = true,
  maxLength = 200,
  onChange,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly disabled: boolean;
  readonly required?: boolean;
  readonly maxLength?: number;
  readonly onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        required={required}
        minLength={2}
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        className={INPUT_CLASS}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
