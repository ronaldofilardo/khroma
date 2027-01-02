import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';

/** Carrega inventário e vínculo de comodato ativo elegíveis para abertura da janela de 30 dias. */
export async function loadWithdrawableComodato(
  tx: TenantTransaction,
  session: Session,
  inventoryId: string,
) {
  const inventory = await tx.equipmentInventory.findUnique({
    where: { id: inventoryId },
    select: { id: true, serialNumber: true, status: true, assignedOrgId: true, currentConsumerAccountId: true },
  });
  if (inventory === null) throw new NotFoundError('Equipamento não encontrado.');
  if (session.scope === 'INTEGRADOR' && inventory.assignedOrgId !== session.organizationId) {
    throw new ForbiddenError('Equipamento não pertence a este integrador.');
  }

  const openWithdrawal = await tx.comodatoWithdrawal.findFirst({
    where: { inventoryId: inventory.id, status: 'AGUARDANDO_DESTINO' },
    select: { id: true },
  });
  if (openWithdrawal !== null) {
    throw new ConflictError('Este equipamento já possui uma janela de retirada em aberto.');
  }

  const activeLink = await tx.comodatoChargeInventory.findFirst({
    where: {
      inventoryId: inventory.id,
      status: { in: ['ACTIVE', 'RESERVED'] },
      comodatoCharge: { status: { not: 'CANCELADA' }, deletedAt: null },
    },
    select: {
      id: true,
      comodatoCharge: {
        select: {
          id: true,
          organizationId: true,
          managerId: true,
          consumerAccountId: true,
          contractItemId: true,
          installments: { orderBy: { installmentNumber: 'asc' }, select: { id: true, status: true, amount: true } },
        },
      },
    },
  });
  if (activeLink === null) {
    throw new ConflictError('Nenhum contrato de comodato ativo encontrado para este equipamento.');
  }
  return { inventory, activeLink };
}
