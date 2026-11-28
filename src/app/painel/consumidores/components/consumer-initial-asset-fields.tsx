'use client';

import { useState } from 'react';
import { Heading } from '@/design-system/typography/heading';
import { Label } from '@/design-system/typography/label';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { INPUT_CLASS } from '@/design-system/tokens/input';

/** Equipamento ou serviço inicial vinculado ao cadastro (opcional). */
export function InitialAssetFields({ products }: { readonly products: readonly ProductOptionDto[] }) {
  const [selectedProductId, setSelectedProductId] = useState('');
  const availableProducts = products.filter(
    (product) => !product.isHardware || (product.availableSerials?.length ?? 0) > 0,
  );
  const selectedProduct = availableProducts.find((prod) => prod.id === selectedProductId);
  const isHardware = selectedProduct?.isHardware ?? false;
  const availableSerials = selectedProduct?.availableSerials ?? [];

  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-4 flex flex-col gap-3">
      <Heading
        as="h4"
        variant="h3"
        className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
      >
        Equipamento / Serviço Inicial (Opcional)
      </Heading>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="conta-product">Produto / Serviço</Label>
          <select
            id="conta-product"
            name="productId"
            value={selectedProductId}
            onChange={(event) => setSelectedProductId(event.target.value)}
            className={INPUT_CLASS}
          >
            <option value="">Nenhum produto agora (adicionar depois)</option>
            {availableProducts.map((product) => (
              <option key={product.id} value={product.id}>
                {product.code} — {product.name} {product.isHardware ? `(${product.availableSerials?.length} em estoque)` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label htmlFor="conta-desc">Local / Identificação</Label>
          <input
            id="conta-desc"
            name="productDescription"
            placeholder="Ex: Guarita Principal"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {isHardware && (
        <div>
          <Label htmlFor="conta-serial">Número de Série (S/N) no Estoque Consignado</Label>
          {availableSerials.length > 0 ? (
            <select id="conta-serial" name="serialNumber" required className={`${INPUT_CLASS} font-mono mt-1`}>
              <option value="">Selecione o S/N no seu estoque...</option>
              {availableSerials.map((record) => (
                <option key={record.serialNumber} value={record.serialNumber}>
                  {record.serialNumber} {record.batchCode ? `(Lote: ${record.batchCode})` : ''}
                </option>
              ))}
            </select>
          ) : (
            <div className="mt-1 rounded border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-500 dark:text-amber-400 font-semibold">
              ⚠️ Nenhum totem deste modelo disponível em seu estoque consignado. Deixe em branco para adicionar depois.
            </div>
          )}
        </div>
      )}

      <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer mt-1">
        <input
          type="checkbox"
          name="initialAssetStatus"
          value="LIGADO"
          defaultChecked
          className="rounded border-[var(--border-default)] accent-[var(--color-primary)]"
        />
        <span>Ativar licença imediatamente (1ª licença cheia à vista, depois mensal)</span>
      </label>
    </div>
  );
}
