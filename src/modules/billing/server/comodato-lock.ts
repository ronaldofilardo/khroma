import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveComodatoHeaderStatus } from '@/modules/billing/domain/comodato-workflow-rules';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';
import { activateStandaloneComodatoHardware } from './comodato-hardware-activation-service';

/**
 * Adquire lock exclusivo no cabeçalho `comodato_charges` para serializar
 * quitação/estorno de parcelas e cálculo do status consolidado.
 */
export async function lockComodatoChargeForUpdate(
  tx: TenantTransaction,
  comodatoChargeId: string,
): Promise<void> {
  if (typeof tx.$queryRaw !== 'function') return;
  await tx.$queryRaw`
    SELECT "id" FROM "comodato_charges"
    WHERE "id" = ${comodatoChargeId}::uuid
    FOR UPDATE
  `;
}

/**
 * Recalcula o status do cabeçalho de comodato relendo as parcelas sob lock.
 */
export async function recomputeComodatoHeaderStatus(
  tx: TenantTransaction,
  comodatoChargeId: string,
  fallbackStatuses: readonly string[],
): Promise<ReturnType<typeof resolveComodatoHeaderStatus>> {
  if (typeof tx.comodatoInstallment?.findMany !== 'function') {
    return resolveComodatoHeaderStatus(fallbackStatuses);
  }
  const rows = await tx.comodatoInstallment.findMany({
    where: { comodatoChargeId },
    select: { status: true },
  });
  return resolveComodatoHeaderStatus(rows.map((entry) => entry.status));
}

export async function finalizePaidComodatoHardwareEffects(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly comodatoChargeId: string;
    readonly contractItemId: string | null;
    readonly activationChargeId: string | null;
    readonly installmentNumber: number;
    readonly confirmedBy: 'GATEWAY' | 'SUPORTE_MANUAL';
    readonly confirmationReason: string;
    readonly actorUserId: string | null;
    readonly signalReason: string;
    readonly now: Date;
  },
): Promise<void> {
  const hardwareOutcome = params.installmentNumber === 1
    ? await activateStandaloneComodatoHardware(tx, {
        organizationId: params.organizationId,
        comodatoChargeId: params.comodatoChargeId,
        contractItemId: params.contractItemId,
        activationChargeId: params.activationChargeId,
        confirmedBy: params.confirmedBy,
        confirmationReason: params.confirmationReason,
        actorUserId: params.actorUserId,
        now: params.now,
      })
    : 'SKIPPED';
  if (!params.contractItemId || hardwareOutcome === 'PENDING_LOCATION') return;
  const canEmit = hardwareOutcome === 'ACTIVATED'
    || typeof tx.contractItem?.findFirst !== 'function'
    || (await tx.contractItem.findFirst({
      where: { id: params.contractItemId, status: 'LIGADO', activationStatus: 'ATIVO', deletedAt: null },
      select: { id: true },
    })) !== null;
  if (!canEmit) return;
  await emitXeqmateSignalsForItems(tx, {
    contractItemIds: [params.contractItemId],
    trigger: 'COMODATO_PAID',
    authorized: true,
    status: 'ACTIVE',
    reason: params.signalReason,
  });
}
