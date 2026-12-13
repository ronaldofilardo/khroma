/**
 * Divisão do 1º boleto da 1ª licença: único (kit + serviços) ou separado
 * (equipamentos × serviços). Espelha o enum `ChargeSplit` do schema sem
 * depender do cliente do banco (R-04/R-05).
 */

export const CHARGE_SPLITS = ['UNICO', 'EQUIPAMENTO', 'SERVICO'] as const;

export type ChargeSplitKind = (typeof CHARGE_SPLITS)[number];

/** Rótulo amigável de cada grupo para o badge do card. */
export function chargeSplitLabel(split: string): string {
  if (split === 'EQUIPAMENTO') return 'Equipamentos';
  if (split === 'SERVICO') return 'Serviços';
  return 'Kit + serviços';
}
