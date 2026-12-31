export function resolveComodatoHeaderStatus(
  installmentStatuses: ReadonlyArray<string>,
): 'EMITIDA' | 'PAGA' | 'VENCIDA' | 'ESTORNADA' | 'CANCELADA' {
  if (installmentStatuses.length === 0) return 'EMITIDA';
  if (installmentStatuses.every((status) => status === 'PAGA')) return 'PAGA';
  if (installmentStatuses.every((status) => status === 'CANCELADA')) return 'CANCELADA';
  if (
    installmentStatuses.every((status) => status === 'PAGA' || status === 'CANCELADA') &&
    installmentStatuses.some((status) => status === 'PAGA')
  ) {
    return 'PAGA';
  }
  if (installmentStatuses.some((status) => status === 'VENCIDA')) return 'VENCIDA';
  if (
    installmentStatuses.some((status) => status === 'ESTORNADA') &&
    !installmentStatuses.some((status) => status === 'PAGA')
  ) {
    return 'ESTORNADA';
  }
  return 'EMITIDA';
}
