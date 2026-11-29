import type {
  BaseContribution,
  DistributionActor,
  DistributionComputation,
  ParticipationRule,
} from './distribution-types';
import { round2, validateParticipations } from './participation-rules';
import { buildGestorLines } from './distribution-gestor-lines';
import { buildSpectLines, buildSupportLine } from './distribution-fixed-actor-lines';

/**
 * Monta as linhas do lote: SUPORTE (resto), SPE (percentual próprio) e
 * Gestores (percentual sobre cada carteira regional). Domínio puro (R-05).
 */
export function computeDistribution(input: {
  readonly period: string;
  readonly rules: readonly ParticipationRule[];
  readonly contributions: readonly BaseContribution[];
}): DistributionComputation | { readonly ok: false; readonly reason: string } {
  const validation = validateParticipations(input.rules);
  if (!validation.ok) return validation;

  const baseAmount = round2(input.contributions.reduce((sum, entry) => sum + entry.amount, 0));
  const licenseCount = input.contributions.reduce((sum, entry) => sum + entry.licenseCount, 0);
  const reportCount = input.contributions.length;

  if (!(baseAmount > 0)) {
    return {
      ok: false,
      reason: `Nenhuma licença quitada no período ${input.period}: nada a apurar.`,
    };
  }

  const byActor = new Map<DistributionActor, ParticipationRule>();
  for (const rule of validation.rules) byActor.set(rule.actor, rule);

  const lines = [
    ...buildSpectLines(byActor.get('SPE'), baseAmount),
    ...buildGestorLines(byActor.get('GESTOR'), input.contributions),
  ];

  const assigned = round2(lines.reduce((sum, line) => sum + line.amount, 0));
  const supportRule = byActor.get('SUPORTE') as ParticipationRule;
  const supportAmount = round2(baseAmount - assigned);
  if (supportAmount < 0) {
    return {
      ok: false,
      reason: 'As participações cadastradas ultrapassam a base apurada. Corrija os percentuais antes de gerar o lote.',
    };
  }

  const supportLine = buildSupportLine(supportRule, baseAmount, supportAmount);

  return {
    baseAmount,
    licenseCount,
    reportCount,
    lines: [supportLine, ...lines],
  };
}

/** Soma das linhas tem de fechar com a base (critério da Sprint I). */
export function closesWithBase(result: DistributionComputation): boolean {
  const total = round2(result.lines.reduce((sum, line) => sum + line.amount, 0));
  return Math.abs(total - round2(result.baseAmount)) <= 0.005;
}
