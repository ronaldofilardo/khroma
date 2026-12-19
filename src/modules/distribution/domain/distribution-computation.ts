import type {
  BaseContribution,
  DistributionComputation,
  ParticipationRule,
} from './distribution-types';
import { round2, validateParticipations } from './participation-rules';
import { buildGestorLines } from './distribution-gestor-lines';
import { buildFixedActorLines, buildSupportLine } from './distribution-fixed-actor-lines';

/**
 * Apura a distribuição: Gestor (% da carteira sobre parcela vigente),
 * fornecedores/empresas (valores absolutos por licença) e Khroma (saldo residual).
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
  const effectiveUnits = input.contributions.reduce(
    (sum, entry) => sum + (entry.effectiveLicenseUnits ?? entry.licenseCount),
    0,
  );
  const reportCount = input.contributions.length;

  if (!(baseAmount > 0)) {
    return { ok: false, reason: `Nenhuma licença quitada no período ${input.period}: nada a apurar.` };
  }

  const supplierRules = validation.rules.filter((rule) => rule.actor === 'FORNECEDOR');
  const supportRule = validation.rules.find((rule) => rule.actor === 'SUPORTE');
  const lines = [
    ...buildFixedActorLines(supplierRules, baseAmount, effectiveUnits),
    ...buildGestorLines(input.contributions),
  ];

  const assigned = round2(lines.reduce((sum, line) => sum + line.amount, 0));
  const supportAmount = round2(baseAmount - assigned);
  if (supportAmount < 0) {
    return {
      ok: false,
      reason: 'Os repasses absolutos e comissões ultrapassam a base apurada. Ajuste os valores antes de gerar o lote.',
    };
  }

  return {
    baseAmount,
    licenseCount,
    reportCount,
    lines: [buildSupportLine(supportRule, baseAmount, supportAmount), ...lines],
  };
}

/** Soma das linhas tem de fechar com a base (critério da Sprint I). */
export function closesWithBase(result: DistributionComputation): boolean {
  const total = round2(result.lines.reduce((sum, line) => sum + line.amount, 0));
  return Math.abs(total - round2(result.baseAmount)) <= 0.005;
}
