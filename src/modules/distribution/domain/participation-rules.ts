import type { ParticipationRule, ValidationResult } from './distribution-types';

export function round2(value: number): number {
  const scaled = value * 100;
  const eps = Number.EPSILON * Math.max(1, Math.abs(scaled)) * 4;
  return Math.round(scaled + (value >= 0 ? eps : -eps)) / 100;
}

/**
 * Valida regras de repasse por produto: suporta múltiplos atores Fornecedor por `role`
 * com valores absolutos em R$; Gestor vem da % na carteira e Khroma é residual.
 */
export function validateParticipations(
  rules: readonly ParticipationRule[],
): ValidationResult {
  const seenKeys = new Set<string>();
  for (const rule of rules) {
    const key = `${rule.actor}:${rule.role}`;
    if (seenKeys.has(key)) {
      return { ok: false, reason: `Participação duplicada para ${rule.role} (${rule.actor}) no mesmo produto.` };
    }
    seenKeys.add(key);

    if (rule.actor === 'FORNECEDOR') {
      const value = rule.shareAmount ?? 0;
      if (value < 0 || (rule.shareAmount === undefined && !(rule.sharePercent > 0))) {
        return { ok: false, reason: `Repasse inválido para ${rule.role} (${rule.actor}).` };
      }
    }
  }

  return { ok: true, rules };
}
