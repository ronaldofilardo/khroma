import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { getVigencyConflictError } from '@/modules/catalog/domain/catalog-vigency-rules';
import { createParticipationInputSchema } from '@/modules/catalog/participation-schemas';
import {
  assertShareDeclared,
  assertSharePercentValid,
  resolveEffectiveSharePercent,
} from './participation-input-validation';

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

  assertShareDeclared(input);
  assertSharePercentValid(input.sharePercent);

  return executeTenantTransaction(session, 'config:participation:manage', async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: input.productId, deletedAt: null },
      select: { id: true, code: true, name: true },
    });
    if (product === null) throw new NotFoundError('Produto não encontrado.');

    const targetTermMonths = input.termMonths ?? 24;
    const currentPrice = await tx.licensePrice.findFirst({
      where: { productId: product.id, termMonths: targetTermMonths, validTo: null },
      orderBy: { validFrom: 'desc' },
      select: { amount: true },
    });

    const effectivePercent = resolveEffectiveSharePercent(
      input,
      currentPrice ? Number(currentPrice.amount) : 0,
    );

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
        termMonths: input.termMonths ?? null,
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
