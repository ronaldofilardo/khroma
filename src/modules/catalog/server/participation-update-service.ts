import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { updateParticipationInputSchema } from '@/modules/catalog/participation-schemas';
import { assertSharePercentValid } from './participation-input-validation';

/** Atualiza a parcela e o papel de uma participação existente. */
export async function updateParticipation(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:participation:manage');

  const parsed = updateParticipationInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para participação.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  assertSharePercentValid(input.sharePercent);

  return executeTenantTransaction(session, 'config:participation:manage', async (tx) => {
    const existing = await tx.productParticipation.findUnique({
      where: { id: input.participationId },
    });
    if (existing === null) {
      throw new NotFoundError('Participação não encontrada.');
    }
    if (existing.status === 'APROVADA') {
      throw new ConflictError('Participação aprovada é imutável; crie uma nova vigência.');
    }

    let calculatedPercent = input.sharePercent ?? Number(existing.sharePercent);
    if (input.shareAmount !== undefined) {
      const currentPrice = await tx.licensePrice.findFirst({
        where: { productId: existing.productId, termMonths: existing.termMonths ?? 24, validTo: null },
        orderBy: { validFrom: 'desc' },
        select: { amount: true },
      });
      const priceAmount = currentPrice ? Number(currentPrice.amount) : 0;
      if (priceAmount > 0) {
        calculatedPercent = Math.min(
          100,
          Math.round((input.shareAmount / priceAmount) * 10000) / 100,
        );
      }
    }

    const updated = await tx.productParticipation.update({
      where: { id: existing.id },
      data: {
        sharePercent: calculatedPercent,
        shareAmount: input.shareAmount !== undefined ? input.shareAmount : existing.shareAmount,
        role: input.role ?? existing.role,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_PARTICIPATION',
      entityType: 'ProductParticipation',
      entityId: existing.id,
      before: {
        sharePercent: Number(existing.sharePercent),
        role: existing.role,
      },
      after: {
        sharePercent: Number(updated.sharePercent),
        role: updated.role,
      },
    });

    return updated;
  });
}
