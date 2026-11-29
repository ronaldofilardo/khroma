import { isVigent, type VigencyWindow } from './catalog-vigency-rules';

export type ParticipationRule = VigencyWindow & {
  readonly status: 'RASCUNHO' | 'APROVADA';
};

/**
 * Participações utilizáveis: só regra APROVADA e vigente entra na divisão
 * (critério da Sprint B: "regra não aprovada não é usada").
 */
export function getUsableParticipations<T extends ParticipationRule>(
  rules: readonly T[],
  at: Date,
): T[] {
  return rules.filter((rule) => rule.status === 'APROVADA' && isVigent(rule, at));
}

/** Valida a parcela de uma participação (0 < parcela <= 100). */
export function getShareValidationError(sharePercent: number): string | null {
  if (!Number.isFinite(sharePercent)) return 'Parcela inválida.';
  if (sharePercent <= 0) return 'A parcela deve ser maior que zero.';
  if (sharePercent > 100) return 'A parcela não pode ultrapassar 100%.';
  return null;
}
