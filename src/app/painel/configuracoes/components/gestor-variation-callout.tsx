'use client';

import { formatMoney } from '@/lib/format';

export function GestorVariationCallout({
  gestorRepass,
  gestorPercentText,
  margemSemGestor,
}: {
  readonly gestorRepass: number;
  readonly gestorPercentText: string;
  readonly margemSemGestor: number;
}) {
  return (
    <div className="rounded border border-indigo-100 bg-indigo-50/70 p-2.5 text-[11px] text-indigo-950 flex flex-col gap-1">
      <div className="font-bold flex items-center gap-1 text-indigo-900 text-[11px]">
        <span>* Variação por Carteira Regional do Gestor:</span>
      </div>
      <p className="text-[10px] text-indigo-900/90 leading-relaxed m-0">
        O valor de {formatMoney(gestorRepass)} ({gestorPercentText}) é a referência contratual padrão do produto.
        Na apuração mensal:
      </p>
      <ul className="text-[10px] text-indigo-900/90 list-disc list-inside space-y-0.5 m-0">
        <li>
          <strong>Sem Gestor (Custódia Direta Khroma):</strong> comissão é R$ 0,00 e a margem Khroma sobe para{' '}
          <strong className="text-emerald-800 font-bold">{formatMoney(margemSemGestor)}</strong>.
        </li>
        <li>
          <strong>Com Gestor Regional:</strong> o repasse efetivo é calculado pelo percentual contratual da carteira (5% a 10%).
        </li>
      </ul>
    </div>
  );
}
