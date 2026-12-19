'use client';

import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { InlineProductMarginBox } from './inline-product-margin-box';

export function InlineProductFinancialFields({
  price,
  setPrice,
  setSupplierComodato,
  setSupplierRepass,
  setGestorRepass,
  setSuporteRepass,
  margemKhroma,
  totalDeducoes,
}: {
  readonly price: number;
  readonly setPrice: (val: number) => void;
  readonly setSupplierComodato: (val: number) => void;
  readonly setSupplierRepass: (val: number) => void;
  readonly setGestorRepass: (val: number) => void;
  readonly setSuporteRepass: (val: number) => void;
  readonly margemKhroma: number;
  readonly totalDeducoes: number;
}) {
  return (
    <div className="border-t border-[var(--border-subtle)] pt-2 space-y-3">
      <span className="block text-xs font-semibold text-[var(--text-primary)]">
        Preço da Licença & Custos da Concessionária (Fornecedor)
      </span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="inline-price">Preço Licença (R$/mês)</Label>
          <input
            id="inline-price"
            name="priceAmount"
            inputMode="decimal"
            placeholder="0,00"
            onChange={(event) => setPrice(Number(event.target.value.replace(',', '.')) || 0)}
            className={`${INPUT_CLASS} font-bold`}
          />
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Preço faturado ao cliente</span>
        </div>
        <div>
          <Label htmlFor="inline-repass">Custo Comodato Fornecedor (Hardware)</Label>
          <input
            id="inline-repass"
            name="repassAmount"
            inputMode="decimal"
            placeholder="0,00"
            onChange={(event) => setSupplierComodato(Number(event.target.value.replace(',', '.')) || 0)}
            className={`${INPUT_CLASS} font-semibold`}
          />
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Pago ao Fornecedor pelo equipamento</span>
        </div>
        <div>
          <Label htmlFor="inline-spe-share">Repasse Operação Fornecedor (Licença)</Label>
          <input
            id="inline-spe-share"
            name="supplierShareAmount"
            inputMode="decimal"
            placeholder="0,00"
            onChange={(event) => setSupplierRepass(Number(event.target.value.replace(',', '.')) || 0)}
            className={`${INPUT_CLASS} font-semibold`}
          />
          <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Fatia do Fornecedor na licença</span>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1 border-t border-[var(--border-subtle)]">
        <div>
          <Label htmlFor="inline-gestor">Repasse Gestor Carteira (R$)</Label>
          <input
            id="inline-gestor"
            name="gestorRepassAmount"
            inputMode="decimal"
            placeholder="0,00"
            onChange={(event) => setGestorRepass(Number(event.target.value.replace(',', '.')) || 0)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <Label htmlFor="inline-suporte">Custo Suporte Khroma (R$)</Label>
          <input
            id="inline-suporte"
            name="suporteRepassAmount"
            inputMode="decimal"
            placeholder="0,00"
            onChange={(event) => setSuporteRepass(Number(event.target.value.replace(',', '.')) || 0)}
            className={INPUT_CLASS}
          />
        </div>
      </div>
      <InlineProductMarginBox price={price} totalDeducoes={totalDeducoes} margemKhroma={margemKhroma} />
    </div>
  );
}
