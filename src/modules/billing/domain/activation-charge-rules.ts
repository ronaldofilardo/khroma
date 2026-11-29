/**
 * Regra da 1ª licença (D-33): a cobrança de ativação é aquela anterior à
 * primeira quitação da conta.
 *
 * A posição na lista é frágil — cobranças canceladas mudam a ordem — então a
 * fonte de verdade é a contagem de cobranças pagas da conta. Domínio puro
 * (R-05): nada de Prisma, UI ou servidor.
 */

export function isActivationCharge(input: {
  readonly priorPaidChargesCount: number;
}): boolean {
  return input.priorPaidChargesCount === 0;
}

/** Cobrança em aberto: só ela avança no fluxo manual de ativação. */
export function isOpenCharge(status: string): boolean {
  return status === 'EMITIDA' || status === 'VENCIDA';
}
