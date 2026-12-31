import type { TenantTransaction } from '@/server/tenant-transaction';

export async function loadContractSnapshot(
  tx: TenantTransaction,
  query: { readonly serialNumber?: string; readonly contractItemId?: string },
) {
  if (typeof tx.contractItem?.findFirst !== 'function') return null;
  const filter = query.contractItemId
    ? { id: query.contractItemId }
    : {
        OR: [
          { serialNumber: query.serialNumber },
          { parentItem: { serialNumber: query.serialNumber } },
        ],
      };

  return tx.contractItem.findFirst({
    where: { deletedAt: null, ...filter },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      organizationId: true,
      consumerAccountId: true,
      serialNumber: true,
      isThirdPartyHardware: true,
      thirdPartyName: true,
      status: true,
      activationStatus: true,
      product: { select: { code: true, name: true, isHardware: true, comodatoMonths: true } },
      parentItem: {
        select: {
          serialNumber: true,
          isThirdPartyHardware: true,
          thirdPartyName: true,
          product: { select: { code: true, name: true, comodatoMonths: true } },
        },
      },
    },
  });
}

export async function loadFinancialFlags(
  tx: TenantTransaction,
  organizationId: string,
  consumerAccountId: string,
  contractItemId: string,
) {
  const blocks = typeof tx.accessBlock?.findMany === 'function'
    ? await tx.accessBlock.findMany({
        where: {
          organizationId,
          endedAt: null,
          OR: [{ scope: 'INTEGRADOR' }, { scope: 'CONTA', consumerAccountId }],
        },
        select: { scope: true },
      })
    : [];

  const overdueComodato = typeof tx.comodatoInstallment?.findFirst === 'function'
    ? await tx.comodatoInstallment.findFirst({
        where: {
          organizationId,
          status: 'VENCIDA',
          comodatoCharge: { OR: [{ contractItemId }, { consumerAccountId }] },
        },
        select: { id: true },
      })
    : null;

  let hasProcessorManualCut = false;
  if (typeof tx.$queryRaw === 'function') {
    const latestCut = await tx.$queryRaw<Array<{ readonly is_cut: boolean }>>`
      SELECT ("event_type" = 'LICENSE_REVOKED') AS is_cut
      FROM "outbox_events"
      WHERE "target_system" = 'XEQMATE'
        AND "payload"->'target'->>'consumerAccountId' = ${consumerAccountId}
        AND "payload"->>'trigger' IN ('PROCESSOR_SIMULATED_CUT', 'SUPPORT_SIMULATED_CUT', 'PROCESSOR_SIMULATED_RELEASE', 'SUPPORT_SIMULATED_RELEASE')
      ORDER BY "created_at" DESC, "id" DESC
      LIMIT 1
    `;
    hasProcessorManualCut = Boolean(latestCut[0]?.is_cut);
  }

  return {
    hasIntegratorBlock: blocks.some((entry) => entry.scope === 'INTEGRADOR'),
    hasConsumerBlock: blocks.some((entry) => entry.scope === 'CONTA'),
    hasComodatoDefault: overdueComodato !== null,
    hasProcessorManualCut,
  };
}
