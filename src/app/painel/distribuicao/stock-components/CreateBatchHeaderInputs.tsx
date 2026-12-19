import { INPUT_CLASS } from '@/design-system/tokens/input';
import type { OptionDto } from '../stock-types';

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
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div>
        <label htmlFor="supplierId" className="block font-semibold mb-1 text-[var(--text-primary)]">
          Fornecedor / Fornecedor Fabricante:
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
          Código do Lote:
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
      <div>
        <label htmlFor="supplierInvoiceNumber" className="block font-semibold mb-1 text-[var(--text-primary)]">
          NF do Fornecedor:
        </label>
        <input
          id="supplierInvoiceNumber"
          name="supplierInvoiceNumber"
          type="text"
          maxLength={100}
          placeholder="Ex: 000123456 (opcional)"
          className={`${INPUT_CLASS} font-mono`}
        />
      </div>
    </div>
  );
}
