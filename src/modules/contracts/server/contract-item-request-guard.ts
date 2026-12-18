import { ConflictError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';

type ReconcileRequestRemovalInput = {
  readonly contractItemId: string;
  readonly organizationId: string;
  readonly userId: string;
  readonly now: Date;
  readonly cancelReason: string;
  readonly actionLabel: string;
};

/**
 * Bloqueia remoção/substituição de ativo com remessa já encaminhada ao Suporte ou
 * parcialmente despachada; cancela automaticamente pedidos PENDENTE sem despacho.
 */
export async function reconcileOpenRequestsOnAssetRemoval(
  tx: TenantTransaction,
  input: ReconcileRequestRemovalInput,
): Promise<void> {
  if (!tx.equipmentRequest?.findMany) return;

  const openRequests = await tx.equipmentRequest.findMany({
    where: {
      contractItemId: input.contractItemId,
      requesterOrgId: input.organizationId,
      status: { in: ['PENDENTE', 'ENCAMINHADO_SUPORTE'] },
      deletedAt: null,
    },
    select: {
      id: true,
      requestCode: true,
      status: true,
      _count: { select: { fulfillments: true } },
    },
  });
  if (openRequests.length === 0) return;

  const blocked = openRequests.find(
    (req) => req.status === 'ENCAMINHADO_SUPORTE' || (req._count?.fulfillments ?? 0) > 0,
  );
  if (blocked) {
    throw new ConflictError(
      `Não é possível ${input.actionLabel} este ativo porque a remessa ${blocked.requestCode} já foi encaminhada ao Suporte ou possui equipamentos despachados.`,
    );
  }

  const pendingIds = openRequests.map((req) => req.id);
  await tx.equipmentRequest.updateMany({
    where: { id: { in: pendingIds }, status: 'PENDENTE' },
    data: {
      status: 'CANCELADO',
      resolvedAt: input.now,
      responseNotes: input.cancelReason,
      updatedBy: input.userId,
    },
  });
}
