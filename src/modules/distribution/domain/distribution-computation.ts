import type {
  BaseContribution,
  DistributionActor,
  DistributionComputation,
  DistributionLineDraft,
  ParticipationRule,
} from './distribution-types';
import { round2, validateParticipations } from './participation-rules';

/**
 * Monta as linhas do lote. A linha do SUPORTE é o que sobra depois de SPE e
 * Gestores, o que absorve resíduo de arredondamento e a base em custódia —
 * assim a soma das linhas é exatamente a base.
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

  const lines: DistributionLineDraft[] = [];

  const speRule = byActor.get('SPE');
  if (speRule !== undefined) {
    const amount = round2((baseAmount * speRule.sharePercent) / 100);
    lines.push({
      actor: 'SPE',
      role: speRule.role,
      actorOrgId: null,
      actorCompanyId: speRule.companyId ?? null,
      sharePercent: speRule.sharePercent,
      baseAmount,
      amount,
      description: `SPE — ${speRule.label ?? speRule.role} (${speRule.sharePercent.toFixed(2)}% da base do produto)`,
    });
  }

  const gestorRule = byActor.get('GESTOR');
  if (gestorRule !== undefined) {
    const byManager = new Map<string, { amount: number; licenseCount: number; name: string }>();
    for (const contribution of input.contributions) {
      if (contribution.managerId === null) continue; // custódia: fica com o SUPORTE (D-04)
      const bucket = byManager.get(contribution.managerId) ?? {
        amount: 0,
        licenseCount: 0,
        name: contribution.managerName ?? 'Gestor',
      };
      bucket.amount = round2(bucket.amount + contribution.amount);
      bucket.licenseCount += contribution.licenseCount;
      byManager.set(contribution.managerId, bucket);
    }

    const ordered = [...byManager.entries()].sort((left, right) => left[1].name.localeCompare(right[1].name));
    for (const [managerId, bucket] of ordered) {
      const amount = round2((bucket.amount * gestorRule.sharePercent) / 100);
      lines.push({
        actor: 'GESTOR',
        role: gestorRule.role,
        actorOrgId: managerId,
        actorCompanyId: null,
        sharePercent: gestorRule.sharePercent,
        baseAmount: bucket.amount,
        amount,
        description: `Gestor — ${bucket.name} (${gestorRule.sharePercent.toFixed(2)}% da carteira: R$ ${bucket.amount.toFixed(2)} em ${bucket.licenseCount} licença(s))`,
      });
    }
  }

  const assigned = round2(lines.reduce((sum, line) => sum + line.amount, 0));
  const supportRule = byActor.get('SUPORTE') as ParticipationRule;
  const supportAmount = round2(baseAmount - assigned);
  if (supportAmount < 0) {
    return {
      ok: false,
      reason: 'As participações cadastradas ultrapassam a base apurada. Corrija os percentuais antes de gerar o lote.',
    };
  }

  const supportLine: DistributionLineDraft = {
    actor: 'SUPORTE',
    role: supportRule.role,
    actorOrgId: null,
    actorCompanyId: null,
    sharePercent: supportRule.sharePercent,
    baseAmount,
    amount: supportAmount,
    description: `SUPORTE (${supportRule.sharePercent.toFixed(2)}% da base do produto)`,
  };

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
