'use client';

import { formatMoney } from '@/lib/format';
import { GestorVariationCallout } from './gestor-variation-callout';

export function ProductEditBalanceSummary({
  price,
  supplierComodato,
  gestorRepass,
  supplierRepass,
  suporteRepass,
}: {
  readonly price: number;
  readonly supplierComodato: number;
  readonly gestorRepass: number;
  readonly supplierRepass: number;
  readonly suporteRepass: number;
}) {
  const totalDeducoes = supplierComodato + gestorRepass + supplierRepass + suporteRepass;
  const margemResidual = price - totalDeducoes;
  const margemSemGestor = price - (supplierComodato + supplierRepass + suporteRepass);
  const isNegative = margemResidual < 0;

  const gestorPercent = price > 0 ? (gestorRepass / price) * 100 : 0;
  const gestorPercentText = `${gestorPercent.toFixed(1).replace('.0', '')}%`;

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 text-xs shadow-xs flex flex-col gap-2.5">
      <span className="border-b border-[var(--border-subtle)] pb-1.5 text-xs font-semibold text-[var(--text-primary)]">
        4. Conferência & Balanço Financeiro da Licença
      </span>

      <div className="flex flex-col gap-1 text-[11px] font-mono">
        <div className="flex justify-between text-[var(--color-text-primary)]">
          <span>Preço Mensal da Licença:</span>
          <span className="font-bold text-[var(--color-text-primary)]">{formatMoney(price)}</span>
        </div>
        <div className="flex justify-between text-[var(--color-text-secondary)]">
          <span>(-) Custo Comodato FORNECEDOR:</span>
          <span>- {formatMoney(supplierComodato)}</span>
        </div>
        <div className="flex justify-between text-[var(--color-text-secondary)]">
          <span>(-) Repasse Gestor da Carteira (Ref. {gestorPercentText}):</span>
          <span>- {formatMoney(gestorRepass)}*</span>
        </div>
        <div className="flex justify-between text-[var(--color-text-secondary)]">
          <span>(-) Repasse Operação FORNECEDOR:</span>
          <span>- {formatMoney(supplierRepass)}</span>
        </div>
        <div className="flex justify-between text-[var(--color-text-secondary)]">
          <span>(-) Custo Suporte Khroma:</span>
          <span>- {formatMoney(suporteRepass)}</span>
        </div>
        <div className="border-t pt-1.5 flex justify-between font-sans text-xs font-bold">
          <span className="text-[var(--color-text-primary)]">(=) Margem Residual Líquida Khroma (Estimada):</span>
          <span className={margemResidual >= 0 ? 'text-[var(--status-active-text)]' : 'text-[var(--status-danger-text)] font-extrabold'}>
            {formatMoney(margemResidual)}
          </span>
        </div>
      </div>

      <GestorVariationCallout
        gestorRepass={gestorRepass}
        gestorPercentText={gestorPercentText}
        margemSemGestor={margemSemGestor}
      />

      <div className="pt-0.5">
        {price <= 0 ? (
          <div className="rounded bg-[var(--status-pending-surface)] border border-[var(--status-pending-border)] p-2 text-[11px] text-[var(--status-pending-text)] font-medium">
            Atenção: Defina o preço da licença para conferir a margem.
          </div>
        ) : isNegative ? (
          <div className="rounded bg-[var(--status-danger-surface)] border border-[var(--status-danger-border)] p-2 text-[11px] text-[var(--status-danger-text)] font-bold">
            Alerta: A soma dos repasses e comodato ({formatMoney(totalDeducoes)}) ultrapassa o preço faturado ({formatMoney(price)}).
          </div>
        ) : (
          <div className="rounded bg-[var(--status-active-surface)] border border-[var(--status-active-border)] p-2 text-[11px] text-[var(--status-active-text)] font-semibold flex items-center justify-between">
            <span>Valores e repasses base conferidos com sucesso.</span>
            <span className="rounded bg-[var(--status-active-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--status-active-text)]">OK</span>
          </div>
        )}
      </div>
    </div>
  );
}
