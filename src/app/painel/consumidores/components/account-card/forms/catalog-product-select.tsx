'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { FormState } from '@/lib/form-state';
import { INPUT_CLASS } from '../constants';

/** Seleção do produto/serviço do catálogo, com optgroups de estoque e serviços. */
export function CatalogProductSelect({
  accountId,
  selectedProductId,
  onProductChange,
  disabled,
  hasInstalledEquipments,
  isHardwareSelected = false,
  availableHardwareProducts,
  generalServices,
  fieldErrors,
}: {
  readonly accountId: string;
  readonly selectedProductId: string;
  readonly onProductChange: (productId: string) => void;
  readonly disabled: boolean;
  readonly hasInstalledEquipments: boolean;
  readonly isHardwareSelected?: boolean;
  readonly availableHardwareProducts: readonly ProductOptionDto[];
  readonly generalServices: readonly ProductOptionDto[];
  readonly fieldErrors: FormState['fieldErrors'];
}) {
  return (
    <div>
      <Label htmlFor={`modal-asset-product-${accountId}`}>
        Produto / Serviço do Catálogo
      </Label>
      <select
        id={`modal-asset-product-${accountId}`}
        name="productId"
        required
        value={selectedProductId}
        onChange={(changeEvent) => onProductChange(changeEvent.target.value)}
        disabled={disabled}
        className={INPUT_CLASS}
      >
        <option value="">
          {hasInstalledEquipments
            ? 'Selecione um equipamento ou serviço…'
            : 'Selecione um equipamento em estoque…'}
        </option>
        {availableHardwareProducts.length > 0 && (
          <optgroup label="Equipamentos Homologados em Estoque">
            {availableHardwareProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {product.code} — {product.name} ({product.availableSerials?.length} em estoque)
              </option>
            ))}
          </optgroup>
        )}
        {hasInstalledEquipments && generalServices.length > 0 && (
          <optgroup label="Serviços & Softwares Khroma">
            {generalServices.map((product) => (
              <option key={product.id} value={product.id}>
                {product.code} — {product.name}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      {!hasInstalledEquipments && !isHardwareSelected && (
        <div className="mt-2 rounded-md border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-2.5 text-xs text-[var(--status-info-text)]">
          ℹ️ <strong>Equipamento Necessário:</strong> Este consumidor ainda não possui equipamentos instalados. Para vincular serviços e licenças Khroma, instale primeiro um equipamento físico homologado ou cadastre um equipamento Não-Khroma.
        </div>
      )}
      {availableHardwareProducts.length === 0 && (
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-2.5 text-xs text-[var(--status-pending-text)]">
          <span>Você não possui totens físicos em estoque consignado.</span>
          <a
            href="/painel/equipamentos"
            className="font-bold underline hover:text-[var(--status-pending-text)] transition-colors self-start sm:self-auto"
          >
            Pedir Remessa ao Gestor / Suporte →
          </a>
        </div>
      )}
      <FieldError message={fieldErrors?.['productId']?.[0]} />
    </div>
  );
}
