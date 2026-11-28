import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getShareValidationError, getVigencyConflictError } from '@/modules/catalog/domain/catalog-rules';
import {
  createParticipationInputSchema,
  updateParticipationInputSchema,
} from '@/modules/catalog/types';

// ---------------------------------------------------------------------------
// Participações (regra inicia em RASCUNHO; aprovação é ação separada)
// ---------------------------------------------------------------------------

/**
 * Participações de receita por produto (Sprint B, §6.1).
 * A regra nasce em RASCUNHO; só a aprovação a torna utilizável na divisão.
 */

export async function createParticipation(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:participation:manage');

  const parsed = createParticipationInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para participação.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  if (input.sharePercent === undefined && input.shareAmount === undefined) {
    throw new ValidationError('Informe a parcela da receita em R$ ou em %.', {
      shareAmount: ['Informe a parcela em R$.'],
    });
  }

  if (input.sharePercent !== undefined) {
    const shareError = getShareValidationError(input.sharePercent);
    if (shareError !== null) {
      throw new ValidationError(shareError, { sharePercent: [shareError] });
    }
  }

  return executeTenantTransaction(session, 'config:participation:manage', async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: input.productId, deletedAt: null },
      select: { id: true, code: true, name: true },
    });
    if (product === null) throw new NotFoundError('Produto não encontrado.');

    const currentPrice = await tx.licensePrice.findFirst({
      where: { productId: product.id, validTo: null },
      orderBy: { validFrom: 'desc' },
      select: { amount: true },
    });

    let effectivePercent = input.sharePercent ?? 0;
    if (input.shareAmount !== undefined) {
      const priceAmount = currentPrice ? Number(currentPrice.amount) : 0;
      effectivePercent =
        priceAmount > 0
          ? Math.min(100, Math.round((input.shareAmount / priceAmount) * 10000) / 100)
          : input.sharePercent ?? 0;
    }

    const openRule = await tx.productParticipation.findFirst({
      where: {
        productId: product.id,
        actor: input.actor,
        role: input.role,
        validTo: null,
      },
      select: { id: true, sharePercent: true, validFrom: true, validTo: true },
    });
    const conflict = getVigencyConflictError(
      input.validFrom,
      openRule === null ? null : { validFrom: openRule.validFrom, validTo: openRule.validTo },
    );
    if (conflict !== null) {
      throw new ValidationError(conflict, { validFrom: [conflict] });
    }

    if (openRule !== null) {
      await tx.productParticipation.update({
        where: { id: openRule.id },
        data: { validTo: input.validFrom },
      });
    }

    const participation = await tx.productParticipation.create({
      data: {
        productId: product.id,
        actor: input.actor,
        role: input.role,
        sharePercent: effectivePercent,
        shareAmount: input.shareAmount ?? null,
        status: 'RASCUNHO',
        validFrom: input.validFrom,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_PARTICIPATION',
      entityType: 'ProductParticipation',
      entityId: participation.id,
      before:
        openRule === null
          ? null
          : {
              sharePercent: Number(openRule.sharePercent),
              status: 'RASCUNHO',
              validFrom: openRule.validFrom,
              validTo: null,
            },
      after: {
        productId: product.id,
        actor: input.actor,
        role: input.role,
        sharePercent: input.sharePercent,
        status: 'RASCUNHO',
        validFrom: input.validFrom,
      },
    });

    return participation;
  });
}

/** Aprova a regra (RASCUNHO → APROVADA). Só regra aprovada é usada (§6.1). */
export async function approveParticipation(session: Session, participationId: string) {
  assertAuthorized(session, 'config:participation:manage');

  if (!/^[0-9a-f-]{36}$/i.test(participationId)) {
    throw new NotFoundError('Participação não encontrada.');
  }

  return executeTenantTransaction(session, 'config:participation:manage', async (tx) => {
    const participation = await tx.productParticipation.findUnique({
      where: { id: participationId },
    });
    if (participation === null) throw new NotFoundError('Participação não encontrada.');
    if (participation.status === 'APROVADA') {
      throw new ConflictError('Participação já está aprovada.');
    }

    const updated = await tx.productParticipation.update({
      where: { id: participation.id },
      data: { status: 'APROVADA' },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'APPROVE_PARTICIPATION',
      entityType: 'ProductParticipation',
      entityId: participation.id,
      before: {
        status: participation.status,
        sharePercent: Number(participation.sharePercent),
      },
      after: { status: updated.status, sharePercent: Number(updated.sharePercent) },
    });

    return updated;
  });
}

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

  if (input.sharePercent !== undefined) {
    const shareError = getShareValidationError(input.sharePercent);
    if (shareError !== null) {
      throw new ValidationError(shareError, { sharePercent: [shareError] });
    }
  }

  return executeTenantTransaction(session, 'config:participation:manage', async (tx) => {
    const existing = await tx.productParticipation.findUnique({
      where: { id: input.participationId },
    });
    if (existing === null) {
      throw new NotFoundError('Participação não encontrada.');
    }

    let calculatedPercent = input.sharePercent ?? Number(existing.sharePercent);
    if (input.shareAmount !== undefined) {
      const currentPrice = await tx.licensePrice.findFirst({
        where: { productId: existing.productId, validTo: null },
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
