import { roundAmount } from '@/modules/billing/domain/decimal-rules';
import {
  computeInvoiceDifference,
  resolveGroupStage,
  type GroupableLine,
  type PeriodGroup,
  type SupplierGroup,
} from './distribution-period-grouping-types';

type ActorKind = 'FORNECEDOR' | 'GESTOR' | 'SUPORTE';

function groupIdentity(line: GroupableLine): { key: string; actor: ActorKind; displayName: string } {
  if (line.actor === 'SUPORTE') return { key: 'suporte:khroma', actor: 'SUPORTE', displayName: 'KHROMA (SUPORTE)' };
  if (line.actor === 'GESTOR') return { key: `gestor:${line.actorOrgId ?? line.role}`, actor: 'GESTOR', displayName: line.orgName ?? line.role };
  return { key: `fornecedor:${line.actorCompanyId ?? line.role}`, actor: 'FORNECEDOR', displayName: line.companyName ?? line.role };
}

function buildSupplierGroups(lines: readonly GroupableLine[]): SupplierGroup[] {
  const buckets = new Map<string, { actor: ActorKind; displayName: string; entries: GroupableLine[] }>();
  for (const line of lines) {
    const meta = groupIdentity(line);
    const current = buckets.get(meta.key) ?? { actor: meta.actor, displayName: meta.displayName, entries: [] };
    current.entries.push(line);
    buckets.set(meta.key, current);
  }
  const orderRank = { FORNECEDOR: 0, GESTOR: 1, SUPORTE: 2 } as const;
  return Array.from(buckets.entries())
    .map(([key, bucket]) => {
      const totalAmount = roundAmount(bucket.entries.reduce((sum, entry) => sum + entry.amount, 0));
      const withInvoice = bucket.entries.find((entry) => entry.invoiceNumber !== null);
      const invoiceAmount = withInvoice?.invoiceAmount ?? null;
      return {
        key, actor: bucket.actor, actorCompanyId: bucket.entries[0]?.actorCompanyId ?? null,
        actorOrgId: bucket.entries[0]?.actorOrgId ?? null, displayName: bucket.displayName, totalAmount,
        invoiceNumber: withInvoice?.invoiceNumber ?? null, invoiceAmount,
        invoiceDifference: computeInvoiceDifference(totalAmount, invoiceAmount),
        stage: resolveGroupStage(bucket.actor, bucket.entries), lines: bucket.entries,
      };
    })
    .sort((left, right) => orderRank[left.actor] - orderRank[right.actor] || left.displayName.localeCompare(right.displayName));
}

export function groupDistributionByPeriodAndSupplier(
  entries: readonly { readonly period: string; readonly lines: readonly GroupableLine[] }[],
): readonly PeriodGroup[] {
  const byPeriod = new Map<string, GroupableLine[]>();
  for (const entry of entries) {
    const list = byPeriod.get(entry.period) ?? [];
    list.push(...entry.lines);
    byPeriod.set(entry.period, list);
  }
  return Array.from(byPeriod.entries())
    .sort(([periodA], [periodB]) => periodB.localeCompare(periodA))
    .map(([period, lines]) => {
      const groups = buildSupplierGroups(lines);
      const sumBy = (actor: ActorKind) => roundAmount(groups.filter((grp) => grp.actor === actor).reduce((sum, grp) => sum + grp.totalAmount, 0));
      const suppliersTotal = sumBy('FORNECEDOR');
      const managersTotal = sumBy('GESTOR');
      const supportTotal = sumBy('SUPORTE');
      return { period, totalAmount: roundAmount(suppliersTotal + managersTotal + supportTotal), suppliersTotal, managersTotal, supportTotal, groups };
    });
}
