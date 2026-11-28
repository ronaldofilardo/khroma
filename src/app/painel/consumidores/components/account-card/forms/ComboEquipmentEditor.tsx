'use client';

import type { FC } from 'react';
import { Label } from '@/design-system/typography/label';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMonthlyPrice } from '@/app/painel/consumidores/utils/formatters';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { INPUT_CLASS } from '../constants';

interface ComboEquipmentEditorProps {
  readonly id: string;
  readonly value: ComboEquipmentDraft;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly removable: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
  readonly onRemove: () => void;
}

export const ComboEquipmentEditor: FC<ComboEquipmentEditorProps> = ({
  id,
  value,
  products,
  disabled,
  removable,
  onChange,
  onRemove,
}) => {
  const catalogEquipment = products.filter(
    (product) => product.isHardware && (product.availableSerials?.length ?? 0) > 0,
  );

  return (
    <fieldset className="flex flex-col gap-2 rounded-lg border border-[var(--border-default)] p-2.5">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={`${id}-is-khroma`}
          className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--text-primary)]"
        >
          <input
            id={`${id}-is-khroma`}
            type="checkbox"
            checked={value.kind === 'catalog'}
            disabled={disabled}
            className="accent-[var(--color-primary)]"
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? {
                      kind: 'catalog',
                      productId: '',
                      description: '',
                      serialNumber: '',
                      status: 'LIGADO',
                    }
                  : {
                      kind: 'thirdParty',
                      name: '',
                      manufacturer: '',
                      serialNumber: '',
                      installationLocation: '',
                      description: '',
                    },
              )
            }
          />
          É equipamento Khroma
        </label>
        {value.kind === 'thirdParty' && (
          <span className="rounded border border-amber-500/30 px-2 py-1 text-[10px] font-semibold text-amber-300">
            Não Khroma · homologação
          </span>
        )}
        {removable && (
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="text-xs font-medium text-rose-400 hover:text-rose-300 disabled:opacity-50"
          >
            Remover
          </button>
        )}
      </div>

      {value.kind === 'catalog' ? (
        <CatalogEquipmentFields
          id={id}
          value={value}
          products={catalogEquipment}
          disabled={disabled}
          onChange={onChange}
        />
      ) : (
        <ThirdPartyEquipmentFields
          id={id}
          value={value}
          disabled={disabled}
          onChange={onChange}
        />
      )}

    </fieldset>
  );
};

function CatalogEquipmentFields({
  id,
  value,
  products,
  disabled,
  onChange,
}: {
  readonly id: string;
  readonly value: Extract<ComboEquipmentDraft, { kind: 'catalog' }>;
  readonly products: readonly ProductOptionDto[];
  readonly disabled: boolean;
  readonly onChange: (value: ComboEquipmentDraft) => void;
}) {
  const selectedProduct = products.find((product) => product.id === value.productId);
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
      <div className="col-span-2 sm:col-span-1">
        <Label htmlFor={`${id}-product`}>Modelo homologado</Label>
        <select
          id={`${id}-product`}
          value={value.productId}
          required
          disabled={disabled}
          className={INPUT_CLASS}
          onChange={(event) =>
            onChange({
              ...value,
              productId: event.target.value,
              serialNumber: '',
              status:
                products.find((product) => product.id === event.target.value)?.currentPrice === null
                  ? 'DESLIGADO'
                  : 'LIGADO',
            })
          }
        >
          <option value="">Selecione modelo em estoque</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.code} — {product.name} · {formatMonthlyPrice(product.currentPrice)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor={`${id}-serial`}>Número de série</Label>
        <select
          id={`${id}-serial`}
          value={value.serialNumber}
          required
          disabled={disabled || selectedProduct === undefined}
          className={`${INPUT_CLASS} font-mono`}
          onChange={(event) => onChange({ ...value, serialNumber: event.target.value })}
        >
          <option value="">Selecione o serial</option>
          {selectedProduct?.availableSerials?.map((record) => (
            <option key={record.serialNumber} value={record.serialNumber}>
              {record.serialNumber}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor={`${id}-description`}>Identificação / local</Label>
        <input
          id={`${id}-description`}
          required
          minLength={2}
          maxLength={200}
          value={value.description}
          disabled={disabled}
          className={INPUT_CLASS}
          onChange={(event) => onChange({ ...value, description: event.target.value })}
          placeholder="Ex.: Totem da portaria"
        />
      </div>
      <div className="flex items-center justify-between gap-3 sm:col-span-3">
        <span className="text-xs text-[var(--text-secondary)]">
          {selectedProduct === undefined
            ? 'Somente equipamentos homologados e com preço podem ser ativados.'
            : `Preço: ${formatMonthlyPrice(selectedProduct.currentPrice)}`}
        </span>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={value.status === 'LIGADO'}
            disabled={disabled || selectedProduct?.currentPrice == null}
            className="accent-[var(--color-primary)]"
            onChange={(event) =>
              onChange({ ...value, status: event.target.checked ? 'LIGADO' : 'DESLIGADO' })
            }
          />
          Ativar
        </label>
      </div>
    </div>
  );
}

function ThirdPartyEquipmentFields({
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
