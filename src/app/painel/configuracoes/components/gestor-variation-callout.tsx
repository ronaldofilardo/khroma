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
    <div className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-2.5 text-[11px] text-[var(--status-info-text)] flex flex-col gap-1">
      <div className="font-bold flex items-center gap-1 text-[var(--status-info-text)] text-[11px]">
        <span>* Variação por Carteira Regional do Gestor:</span>
      </div>
      <p className="text-[10px] text-[var(--status-info-text)] leading-relaxed m-0">
        O valor de {formatMoney(gestorRepass)} ({gestorPercentText}) é a referência contratual padrão do produto.
        Na apuração mensal:
      </p>
      <ul className="text-[10px] text-[var(--status-info-text)] list-disc list-inside space-y-0.5 m-0">
        <li>
          <strong>Sem Gestor (Custódia Direta Khroma):</strong> comissão é R$ 0,00 e a margem Khroma sobe para{' '}
          <strong className="text-[var(--status-active-text)] font-bold">{formatMoney(margemSemGestor)}</strong>.
        </li>
        <li>
          <strong>Com Gestor Regional:</strong> o repasse efetivo é calculado pelo percentual contratual da carteira (5% a 10%).
        </li>
      </ul>
    </div>
  );
}
