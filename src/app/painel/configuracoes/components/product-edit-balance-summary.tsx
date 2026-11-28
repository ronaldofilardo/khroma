'use client';

import { formatMoney } from '@/lib/format';
import { GestorVariationCallout } from './gestor-variation-callout';

export function ProductEditBalanceSummary({
  price,
  speComodato,
  gestorRepass,
  speRepass,
  suporteRepass,
}: {
  readonly price: number;
  readonly speComodato: number;
  readonly gestorRepass: number;
  readonly speRepass: number;
  readonly suporteRepass: number;
}) {
  const totalDeducoes = speComodato + gestorRepass + speRepass + suporteRepass;
  const margemResidual = price - totalDeducoes;
  const margemSemGestor = price - (speComodato + speRepass + suporteRepass);
  const isNegative = margemResidual < 0;

  const gestorPercent = price > 0 ? (gestorRepass / price) * 100 : 0;
  const gestorPercentText = `${gestorPercent.toFixed(1).replace('.0', '')}%`;

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3.5 text-xs shadow-xs flex flex-col gap-2.5">
      <span className="font-bold text-gray-800 uppercase tracking-wider text-[11px] border-b pb-1.5">
        4. Conferência & Balanço Financeiro da Licença
      </span>

      <div className="flex flex-col gap-1 text-[11px] font-mono">
        <div className="flex justify-between text-gray-700">
          <span>Preço Mensal da Licença:</span>
          <span className="font-bold text-gray-900">{formatMoney(price)}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>(-) Custo Comodato SPE:</span>
          <span>- {formatMoney(speComodato)}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>(-) Repasse Gestor da Carteira (Ref. {gestorPercentText}):</span>
          <span>- {formatMoney(gestorRepass)}*</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>(-) Repasse Operação SPE:</span>
          <span>- {formatMoney(speRepass)}</span>
        </div>
        <div className="flex justify-between text-gray-500">
          <span>(-) Custo Suporte Khroma:</span>
          <span>- {formatMoney(suporteRepass)}</span>
        </div>
        <div className="border-t pt-1.5 flex justify-between font-sans text-xs font-bold">
          <span className="text-gray-900">(=) Margem Residual Líquida Khroma (Estimada):</span>
          <span className={margemResidual >= 0 ? 'text-emerald-700' : 'text-rose-700 font-extrabold'}>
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
          <div className="rounded bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-800 font-medium">
            Atenção: Defina o preço da licença para conferir a margem.
          </div>
        ) : isNegative ? (
          <div className="rounded bg-rose-50 border border-rose-300 p-2 text-[11px] text-rose-800 font-bold">
            Alerta: A soma dos repasses e comodato ({formatMoney(totalDeducoes)}) ultrapassa o preço faturado ({formatMoney(price)}).
          </div>
        ) : (
          <div className="rounded bg-emerald-50 border border-emerald-200 p-2 text-[11px] text-emerald-800 font-semibold flex items-center justify-between">
            <span>Valores e repasses base conferidos com sucesso.</span>
            <span className="rounded bg-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">OK</span>
          </div>
        )}
      </div>
    </div>
  );
}
