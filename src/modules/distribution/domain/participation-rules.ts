import type { DistributionActor, ParticipationRule, ValidationResult } from './distribution-types';

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Participações precisam fechar 100% e ter o SUPORTE cadastrado (D-22). */
export function validateParticipations(
  rules: readonly ParticipationRule[],
): ValidationResult {
  if (rules.length === 0) {
    return {
      ok: false,
      reason: 'Nenhuma participação aprovada para o produto. Cadastre e aprove as participações antes de apurar.',
    };
  }

  const seen = new Set<DistributionActor>();
  for (const rule of rules) {
    if (seen.has(rule.actor)) {
      return { ok: false, reason: `Participação duplicada para o ator ${rule.actor} no mesmo produto.` };
    }
    seen.add(rule.actor);
    if (!(rule.sharePercent > 0)) {
      return { ok: false, reason: `Participação do ator ${rule.actor} precisa ser maior que zero.` };
    }
  }

  if (!seen.has('SUPORTE')) {
    return { ok: false, reason: 'O SUPORTE precisa de participação cadastrada: é ele quem recebe e redistribui a base.' };
  }

  const total = round2(rules.reduce((sum, rule) => sum + rule.sharePercent, 0));
  if (Math.abs(total - 100) > 0.005) {
    const gap = round2(100 - total);
    const direction = gap > 0 ? `faltam ${gap.toFixed(2)}%` : `sobram ${Math.abs(gap).toFixed(2)}%`;
    return {
      ok: false,
      reason: `As participações do produto somam ${total.toFixed(2)}% da base (${direction}). A distribuição só é gerada quando fecham 100%.`,
    };
  }

  return { ok: true, rules };
}
