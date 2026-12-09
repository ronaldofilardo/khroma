import type { Prisma } from '@prisma/client';

/**
 * Serializa atendimentos concorrentes do mesmo pedido via lock pessimista na linha,
 * ignorado automaticamente quando a transação é um mock unitário sem `$queryRaw`.
 */
export async function lockEquipmentRequest(
  tx: Prisma.TransactionClient,
  requestId: string,
): Promise<void> {
  if (typeof tx.$queryRaw !== 'function') return;
  await tx.$queryRaw`
    SELECT "id" FROM "equipment_requests"
    WHERE "id" = ${requestId}::uuid
    FOR UPDATE
  `;
}
