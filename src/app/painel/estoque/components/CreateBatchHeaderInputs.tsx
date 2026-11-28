import { INPUT_CLASS } from '@/design-system/tokens/input';
import type { OptionDto } from '../types';

type HeaderInputsProps = {
  readonly suppliers: readonly OptionDto[];
  readonly selectedSupplierId: string;
  readonly onSupplierChange: (supplierId: string) => void;
};

export function CreateBatchHeaderInputs({
  suppliers,
  selectedSupplierId,
  onSupplierChange,
}: HeaderInputsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label htmlFor="supplierId" className="block font-semibold mb-1 text-[var(--text-primary)]">
          Fornecedor / SPE Fabricante:
        </label>
        <select
          id="supplierId"
          name="supplierId"
          required
          value={selectedSupplierId}
          onChange={(event) => onSupplierChange(event.target.value)}
          className={INPUT_CLASS}
        >
          <option value="">Selecione o fornecedor...</option>
          {suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="code" className="block font-semibold mb-1 text-[var(--text-primary)]">
          Código do Lote / Remessa / NF:
        </label>
        <input
          id="code"
          name="code"
          type="text"
          required
          placeholder="Ex: LOT-2026-MANTEX-01"
          className={`${INPUT_CLASS} font-mono`}
        />
      </div>
    </div>
  );
}
