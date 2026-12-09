import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';

export async function getEquipmentsByConsumer(session: Session, consumerAccountId: string) {
  assertAuthorized(session, 'billing:read');

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const account = await tx.consumerAccount.findUnique({
      where: { id: consumerAccountId, deletedAt: null },
      select: {
        id: true,
        name: true,
        organizationId: true,
      },
    });

    if (account === null) throw new NotFoundError('Consumidor não encontrado.');

    const organization = await tx.organization.findUnique({
      where: { id: account.organizationId },
      select: { id: true, name: true, managerId: true },
    });

    if (session.scope === 'INTEGRADOR' && account.organizationId !== session.organizationId) {
      throw new ForbiddenError('Acesso a consumidor fora da sua organização.');
    }
    if (session.scope === 'GESTOR' && organization?.managerId !== session.organizationId) {
      throw new ForbiddenError('Acesso a consumidor fora da sua carteira.');
    }

    const [contractServices, accessBlocks] = await Promise.all([
      tx.contractItem.findMany({
        where: { consumerAccountId, deletedAt: null },
        include: {
          product: { select: { name: true, code: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      tx.accessBlock.findMany({
        where: { consumerAccountId },
        orderBy: { startedAt: 'desc' },
      }),
    ]);

    const serialNumbers = contractServices
      .map((entry) => entry.serialNumber)
      .filter((serial): serial is string => serial !== null && serial.trim() !== '');

    const inventories =
      serialNumbers.length > 0
        ? await tx.equipmentInventory.findMany({
            where: { serialNumber: { in: serialNumbers } },
            select: { serialNumber: true, status: true, activationStatus: true },
          })
        : [];

    const inventoryMap = new Map(inventories.map((entry) => [entry.serialNumber, entry]));
    const isSuporte = session.scope === 'SUPORTE';

    return {
      consumerAccountId: account.id,
      consumerName: account.name,
      integratorName: organization?.name ?? '',
      services: contractServices.map((service) => ({
        id: service.id,
        description: service.description,
        productName: service.product?.name ?? service.thirdPartyName ?? 'Equipamento próprio',
        productCode: service.product?.code ?? 'TERCEIRO',
        serialNumber: service.serialNumber,
        status: service.status,
        activationStatus: service.activationStatus,
        paymentConfirmedAt: service.paymentConfirmedAt,
        enabledAt: service.enabledAt,
        confirmedBy: service.confirmedBy,
        confirmationReason: isSuporte ? service.confirmationReason : null,
        equipment: service.serialNumber ? inventoryMap.get(service.serialNumber) ?? null : null,
      })),
      blocks: accessBlocks.map((block) => ({
        id: block.id,
        startedAt: block.startedAt,
        endedAt: block.endedAt,
        reason: block.reason,
        active: block.endedAt === null,
      })),
    };
  });
}
