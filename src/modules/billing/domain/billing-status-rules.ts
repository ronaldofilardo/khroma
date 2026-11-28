/** Pagamento (webhook) só processa cobrança em aberto; repetido é ignorado. */
export function getChargePaymentOutcome(status: string): 'PROCESS' | 'IGNORED' {
  return status === 'EMITIDA' || status === 'VENCIDA' ? 'PROCESS' : 'IGNORED';
}

/** Cancelamento antes do pagamento (Sprint E: não gera taxa). */
export function canCancelCharge(status: string): boolean {
  return status === 'EMITIDA' || status === 'VENCIDA';
}

/** Quitação do relatório: só em aberto; repetido é ignorado. */
export function getReportPaymentOutcome(status: string): 'PROCESS' | 'IGNORED' {
  return status === 'AGUARDANDO_PAGAMENTO' || status === 'VENCIDO' ? 'PROCESS' : 'IGNORED';
}
