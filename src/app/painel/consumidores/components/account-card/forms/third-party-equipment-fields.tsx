'use client';

import { Label } from '@/design-system/typography/label';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { INPUT_CLASS } from '../constants';

/** Campos do equipamento Não Khroma: marca, modelo, S/N e local de instalação. */
export function ThirdPartyEquipmentFields({
  id,
  value,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly value: Extract<KitEquipmentDraft, { kind: 'thirdParty' }>;
  readonly disabled: boolean;
  readonly onChange: (value: KitEquipmentDraft) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Field
        id={`${id}-manufacturer`}
        label="Marca"
        value={value.manufacturer}
        disabled={disabled}
        onChange={(manufacturer) => onChange({ ...value, manufacturer })}
      />
      <Field
        id={`${id}-name`}
        label="Modelo"
        value={value.name}
        disabled={disabled}
        onChange={(name) => onChange({ ...value, name })}
      />
      <Field
        id={`${id}-serial`}
        label="Número de série (S/N)"
        value={value.serialNumber}
        disabled={disabled}
        maxLength={100}
        onChange={(serialNumber) => onChange({ ...value, serialNumber })}
      />
      <Field
        id={`${id}-location`}
        label="Local de instalação"
        value={value.installationLocation}
        disabled={disabled}
        onChange={(installationLocation) => onChange({ ...value, installationLocation })}
      />
      <p className="text-[11px] text-[var(--status-pending-text)] sm:col-span-2">
        Equipamento próprio do cliente (sem comodato). Apenas registrado; não requer atendimento do Suporte ou Gestor.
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
