import type { TenantTransaction } from '@/server/tenant-transaction';
import { emitXeqmateSignalsForScope } from '@/modules/equipment/server/xeqmate-signal-emitter';

export async function emitClosingSettlementXeqmateSignals(
  tx: TenantTransaction,
  params: { readonly reportId: string; readonly organizationId: string },
): Promise<void> {
  const openDisputes =
    tx.closingReportDispute && typeof tx.closingReportDispute.findMany === 'function'
      ? await tx.closingReportDispute.findMany({
          where: { reportId: params.reportId, status: 'ABERTA' },
          select: { line: { select: { contractItemId: true } } },
        })
      : [];

  const disputedItemIds = (Array.isArray(openDisputes) ? openDisputes : [])
    .map((entry) => entry.line?.contractItemId ?? null)
    .filter((id): id is string => Boolean(id));

  const isPartial = disputedItemIds.length > 0;
  await emitXeqmateSignalsForScope(tx, {
    organizationId: params.organizationId,
    consumerAccountId: null,
    trigger: isPartial ? 'CLOSING_PARTIAL_SETTLED' : 'CLOSING_SETTLED',
    authorized: true,
    status: 'ACTIVE',
    reason: isPartial
      ? 'Fechamento quitado parcialmente; itens sem contestação liberados para XEQMATE.'
      : 'Fechamento mensal quitado pelo SUPORTE.',
    excludeItemIds: disputedItemIds,
  });
}

export async function emitComplementSettlementXeqmateSignals(
  tx: TenantTransaction,
  organizationId: string,
): Promise<void> {
  await emitXeqmateSignalsForScope(tx, {
    organizationId,
    consumerAccountId: null,
    trigger: 'CLOSING_SETTLED',
    authorized: true,
    status: 'ACTIVE',
    reason: 'Cobrança complementar do fechamento quitada pelo SUPORTE.',
  });
}
