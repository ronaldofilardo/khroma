import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { updateFullProductInputSchema } from '@/modules/catalog/product-schemas';
import { assertHardwareComodatoPricing } from '@/modules/catalog/product-commercial-schema';
import type { ParticipationActor } from '@/modules/catalog/catalog-field-schemas';
import { syncFullProductCompanyLink } from './product-company-link-sync-service';
import { syncFullProductActorParticipation } from './product-participation-sync-service';
import { syncProductHardwareLinksForMutation } from './product-hardware-service-sync';

function assertRepassWithinBasePrice(
  input: {
    readonly xeqmateRepassAmount?: number;
    readonly sierraRepassAmount?: number;
    readonly mktRepassAmount?: number;
    readonly omniRepassAmount?: number;
  },
  priceBase: number,
) {
  const total =
    (input.xeqmateRepassAmount ?? 0) + (input.sierraRepassAmount ?? 0) +
    (input.mktRepassAmount ?? 0) + (input.omniRepassAmount ?? 0);
  if (priceBase > 0 && total > priceBase) {
    throw new ValidationError('Soma dos repasses fixos excede o preço vigente de 24 meses.', {
      xeqmateRepassAmount: ['Soma dos repasses excede o preço vigente de 24 meses.'],
    });
  }
}

/**
 * Edição completa do produto (Sprint B, §6.1): atualiza os campos e
 * sincroniza preço, vínculo empresa, repasses e serviços de hardware.
 */
export async function updateFullProduct(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = updateFullProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  assertHardwareComodatoPricing(input);

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id: input.productId },
    });
    if (existing === null || existing.deletedAt !== null) {
      throw new NotFoundError('Produto não encontrado.');
    }

    const updated = await tx.product.update({
      where: { id: existing.id },
      data: {
        name: input.name,
        description: input.description !== undefined ? input.description : existing.description,
        isHardware: input.isHardware !== undefined ? input.isHardware : existing.isHardware,
        hardwareCategory: input.isHardware === false ? null : (input.hardwareCategory !== undefined ? input.hardwareCategory : existing.hardwareCategory),
        hasComodato: input.hasComodato !== undefined ? input.hasComodato : existing.hasComodato,
        comodatoMonths:
          input.comodatoMonths !== undefined ? input.comodatoMonths : existing.comodatoMonths,
        ...(input.equipmentPrice !== undefined ? { equipmentPrice: input.equipmentPrice } : {}),
        active: input.active !== undefined ? input.active : existing.active,
      },
    });

    await syncFullProductCompanyLink(tx, updated.id, input.companyId, input.repassAmount);

    const now = new Date();
    const open24Price = await tx.licensePrice.findFirst({
      where: {
        productId: updated.id,
        termMonths: 24,
        validFrom: { lte: now },
        OR: [{ validTo: null }, { validTo: { gt: now } }],
      },
      orderBy: { validFrom: 'desc' },
      select: { amount: true },
    });
    const priceBase = open24Price ? Number(String(open24Price.amount)) : 0;
    assertRepassWithinBasePrice(input, priceBase);
    const actorEntries: Array<{ actor: ParticipationActor; role: string; amount?: number }> = [
      { actor: 'FORNECEDOR', role: 'XEQMATE', amount: input.xeqmateRepassAmount },
      { actor: 'FORNECEDOR', role: 'SIERRA', amount: input.sierraRepassAmount },
      { actor: 'FORNECEDOR', role: 'MKT', amount: input.mktRepassAmount },
      { actor: 'FORNECEDOR', role: 'OMNI', amount: input.omniRepassAmount },
    ];
    for (const actorItem of actorEntries) {
      if (actorItem.amount !== undefined) {
        await syncFullProductActorParticipation(tx, updated.id, actorItem.actor, actorItem.role, actorItem.amount, priceBase);
      }
    }
    const syncedServices = await syncProductHardwareLinksForMutation(tx, {
      mode: 'update', isHardware: updated.isHardware, hardwareCategory: updated.hardwareCategory, productId: updated.id,
      baseServiceIds: input.baseServiceIds, associatedServiceIds: input.associatedServiceIds,
    });
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_FULL_PRODUCT', entityType: 'Product', entityId: updated.id,
      before: { name: existing.name, isHardware: existing.isHardware, hasComodato: existing.hasComodato, active: existing.active, ...syncedServices.before },
      after: { name: updated.name, isHardware: updated.isHardware, hasComodato: updated.hasComodato, active: updated.active, companyId: input.companyId, repassAmount: input.repassAmount, ...syncedServices.after },
    });

    return updated;
  });
}
