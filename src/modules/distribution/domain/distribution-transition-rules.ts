/** Transição de status do lote (Q-12): PREVISTO → PAGO → CONCILIADO. */
export function canTransitionRun(
  from: 'PREVISTO' | 'PAGO' | 'CONCILIADO',
  to: 'PREVISTO' | 'PAGO' | 'CONCILIADO',
): boolean {
  if (from === to) return false;
  if (from === 'PREVISTO') return to === 'PAGO';
  if (from === 'PAGO') return to === 'CONCILIADO';
  return false;
}

/** Transição válida com motivo em pt-BR quando não for. */
export function getTransitionError(
  from: 'PREVISTO' | 'PAGO' | 'CONCILIADO',
  to: 'PREVISTO' | 'PAGO' | 'CONCILIADO',
): string | null {
  if (canTransitionRun(from, to)) return null;
  if (from === to) return `O lote já está como ${from}.`;
  if (from === 'CONCILIADO') return 'Lote já conciliado: nenhuma alteração é permitida.';
  if (from === 'PREVISTO' && to === 'CONCILIADO') {
    return 'Marque o lote como PAGO antes de conciliar.';
  }
  return 'Transição de status inválida para o lote de distribuição.';
}
