import type { Prisma } from '@prisma/client';
import { ConflictError, ValidationError } from '@/server/errors';

type ReserveInput = {
  readonly comodatoChargeId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly serialNumbers: readonly string[];
  readonly actorScope: string;
  readonly actorOrgId: string;
};

/**
 * Pré-reserva S/Ns do estoque no envio do boleto da 1ª parcela do comodato (1.B).
 * Impede colisão de S/Ns já reservados ou ativos em outro comodato.
 */
export async function reserveComodatoSerialsInTx(
  tx: Prisma.TransactionClient,
  input: ReserveInput,
): Promise<string[]> {
  if (typeof tx.comodatoChargeInventory?.findMany !== 'function') return [];

  const uniqueSerials = [...new Set(input.serialNumbers.map((sn) => sn.trim()).filter(Boolean))];
  if (uniqueSerials.length === 0) return [];
  if (uniqueSerials.length !== input.quantity) {
    throw new ValidationError(
      `Selecione exatamente ${input.quantity} número(s) de série para pré-reservar neste comodato.`,
    );
  }

  const statusFilter = input.actorScope === 'GESTOR' ? 'ESTOQUE_GESTOR' : 'EM_ESTOQUE';
  const matched = await tx.equipmentInventory.findMany({
    where: {
      serialNumber: { in: uniqueSerials },
      productId: input.productId,
      status: statusFilter,
      parentInventoryId: null,
      ...(input.actorScope === 'GESTOR' ? { distributorOrgId: input.actorOrgId } : {}),
    },
    select: { id: true, serialNumber: true },
  });
  if (matched.length !== uniqueSerials.length) {
    throw new ConflictError(
      `Um ou mais seriais não estão disponíveis em ${statusFilter} para este equipamento.`,
    );
  }

  const matchedIds = matched.map((row) => row.id);
  const conflicting = await tx.comodatoChargeInventory.findMany({
    where: {
      inventoryId: { in: matchedIds },
      comodatoChargeId: { not: input.comodatoChargeId },
      status: { in: ['RESERVED', 'ACTIVE'] },
    },
    select: { inventory: { select: { serialNumber: true } } },
  });
  if (conflicting.length > 0) {
    const busy = conflicting.map((row) => row.inventory.serialNumber).join(', ');
    throw new ConflictError(`S/N já reservado ou vinculado a outro comodato: ${busy}.`);
  }

  for (const row of matched) {
    await tx.comodatoChargeInventory.upsert({
      where: {
        comodatoChargeId_inventoryId: {
          comodatoChargeId: input.comodatoChargeId,
          inventoryId: row.id,
        },
      },
      create: { comodatoChargeId: input.comodatoChargeId, inventoryId: row.id, status: 'RESERVED' },
      update: { status: 'RESERVED', replacedAt: null },
    });
  }
  return matched.map((row) => row.serialNumber);
}
