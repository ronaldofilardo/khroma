import type { ActivationConfirmedBy } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';

/**
 * Libera os itens da conta que estavam AGUARDANDO_PAGAMENTO quando uma
 * cobrança é confirmada: vale para a 1ª licença (Etapa 4 do fluxo manual)
 * e para os ciclos seguintes — P5: nova licença em conta já quitada ativa
 * na próxima quitação. O `confirmedBy` da cobrança é gravado pelo chamador.
 */
export async function activateServicesForCharge(
  tx: TenantTransaction,
  charge: {
    readonly id: string;
    readonly organizationId: string;
    readonly consumerAccountId: string;
  },
  confirmedBy: ActivationConfirmedBy,
  confirmationReason?: string | null,
  actorUserId?: string | null,
): Promise<{ activatedCount: number; activatedIds: string[] }> {
  const billedLines = await tx.chargeItem.findMany({
    where: {
      chargeId: charge.id,
      type: 'SERVICO',
      contractItemId: { not: null },
      deletedAt: null,
    },
    select: { contractItemId: true },
  });
  const billedIds = [
    ...new Set(
      (Array.isArray(billedLines) ? billedLines : [])
        .map((line) => line.contractItemId)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  if (billedIds.length === 0) {
    return { activatedCount: 0, activatedIds: [] };
  }

  const foundRecords = await tx.contractItem.findMany({
    where: {
      id: { in: billedIds },
      consumerAccountId: charge.consumerAccountId,
      status: 'LIGADO',
      activationStatus: 'AGUARDANDO_PAGAMENTO',
      deletedAt: null,
    },
    select: {
      id: true,
      serialNumber: true,
      parentItem: { select: { serialNumber: true } },
    },
  });
  const pendingRecords = Array.isArray(foundRecords) ? foundRecords : [];

  if (pendingRecords.length === 0) {
    return { activatedCount: 0, activatedIds: [] };
  }

  const now = new Date();
  const activatedIds: string[] = [];

  for (const record of pendingRecords) {
    await tx.contractItem.update({
      where: { id: record.id, organizationId: charge.organizationId },
      data: {
        activationStatus: 'ATIVO',
        paymentConfirmedAt: now,
        enabledAt: now,
        confirmedBy,
        confirmationReason: confirmationReason ?? null,
      },
    });

    const serial = record.serialNumber?.trim() || record.parentItem?.serialNumber?.trim() || '';
    if (serial !== '') {
      await tx.equipmentInventory.updateMany({
        where: { serialNumber: serial, assignedOrgId: charge.organizationId },
        data: { activationStatus: 'ATIVO' },
      });
    }

    await recordAudit(tx, actorUserId ?? null, charge.organizationId, {
      action: 'ACTIVATE_SERVICE_BY_PAYMENT',
      entityType: 'ContractItem',
      entityId: record.id,
      before: { activationStatus: 'AGUARDANDO_PAGAMENTO' },
      after: {
        activationStatus: 'ATIVO',
        confirmedBy,
        confirmationReason: confirmationReason ?? null,
        at: now,
      },
    });

    activatedIds.push(record.id);
  }

  return { activatedCount: activatedIds.length, activatedIds };
}
