import type {
  BaseContribution,
  DistributionComputation,
  ParticipationRule,
} from './distribution-types';
import { fromCents, toCents } from '@/modules/billing/domain/decimal-rules';
import { validateParticipations } from './participation-rules';
import { buildGestorLines } from './distribution-gestor-lines';
import { buildFixedActorLines, buildSupportLine } from './distribution-fixed-actor-lines';

/**
 * Apura a distribuição: Gestor (% da carteira sobre parcela vigente),
 * fornecedores/empresas (valores absolutos por licença) e Khroma (saldo residual).
 * Somas monetárias operam em centavos inteiros para fechamento exato.
 */
export function computeDistribution(input: {
  readonly period: string;
  readonly rules: readonly ParticipationRule[];
  readonly contributions: readonly BaseContribution[];
}): DistributionComputation | { readonly ok: false; readonly reason: string } {
  const validation = validateParticipations(input.rules);
  if (!validation.ok) return validation;

  const baseCents = input.contributions.reduce((sum, entry) => sum + toCents(entry.amount), 0);
  const baseAmount = fromCents(baseCents);
  const licenseCount = input.contributions.reduce((sum, entry) => sum + entry.licenseCount, 0);
  const effectiveUnits = input.contributions.reduce(
    (sum, entry) => sum + (entry.effectiveLicenseUnits ?? entry.licenseCount),
    0,
  );
  const reportCount = input.contributions.length;

  if (!(baseCents > 0)) {
    return { ok: false, reason: `Nenhuma licença quitada no período ${input.period}: nada a apurar.` };
  }

  const supplierRules = validation.rules.filter((rule) => rule.actor === 'FORNECEDOR');
  const supportRule = validation.rules.find((rule) => rule.actor === 'SUPORTE');
  const lines = [
    ...buildFixedActorLines(supplierRules, baseAmount, effectiveUnits),
    ...buildGestorLines(input.contributions),
  ];

  const assignedCents = lines.reduce((sum, line) => sum + toCents(line.amount), 0);
  const supportCents = baseCents - assignedCents;
  if (supportCents < 0) {
    return {
      ok: false,
      reason: 'Os repasses absolutos e comissões ultrapassam a base apurada. Ajuste os valores antes de gerar o lote.',
    };
  }

  return {
    baseAmount,
    licenseCount,
    reportCount,
    lines: [buildSupportLine(supportRule, baseAmount, fromCents(supportCents)), ...lines],
  };
}

/** Soma das linhas tem de fechar exatamente ao centavo com a base (critério da Sprint I). */
export function closesWithBase(result: DistributionComputation): boolean {
  const totalCents = result.lines.reduce((sum, line) => sum + toCents(line.amount), 0);
  return totalCents === toCents(result.baseAmount);
}
