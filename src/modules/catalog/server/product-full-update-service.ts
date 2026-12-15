import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { updateFullProductInputSchema } from '@/modules/catalog/product-schemas';
import { assertHardwareComodatoPricing } from '@/modules/catalog/product-commercial-schema';
import type { ParticipationActor } from '@/modules/catalog/catalog-field-schemas';
import { syncFullProductPrice } from './product-price-sync-service';
import { syncFullProductCompanyLink } from './product-company-link-sync-service';
import { syncFullProductActorParticipation } from './product-participation-sync-service';
import { syncProductHardwareServices } from './product-hardware-service-sync';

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
        hasComodato: input.hasComodato !== undefined ? input.hasComodato : existing.hasComodato,
        comodatoMonths:
          input.comodatoMonths !== undefined ? input.comodatoMonths : existing.comodatoMonths,
        ...(input.equipmentPrice !== undefined ? { equipmentPrice: input.equipmentPrice } : {}),
        active: input.active !== undefined ? input.active : existing.active,
      },
    });

    await syncFullProductPrice(tx, updated.id, input.priceAmount, {
      priceAmount36: input.priceAmount36,
      priceAmount48: input.priceAmount48,
    });
    await syncFullProductCompanyLink(tx, updated.id, input.companyId, input.repassAmount);

    const priceBase = input.priceAmount ?? 0;
    const actorEntries: Array<{ actor: ParticipationActor; role: string; amount?: number }> = [
      { actor: 'SUPORTE', role: 'KHROMA', amount: input.khromaRepassAmount },
      { actor: 'SPE', role: 'XEQMATE', amount: input.xeqmateRepassAmount },
      { actor: 'SPE', role: 'SIERRA', amount: input.sierraRepassAmount },
      { actor: 'SPE', role: 'MKT', amount: input.mktRepassAmount },
      { actor: 'SPE', role: 'OMNI', amount: input.omniRepassAmount },
      { actor: 'GESTOR', role: 'GESTOR', amount: input.gestorRepassAmount },
    ];

    for (const actorItem of actorEntries) {
      if (actorItem.amount !== undefined) {
        await syncFullProductActorParticipation(
          tx,
          updated.id,
          actorItem.actor,
          actorItem.role,
          actorItem.amount,
          priceBase,
        );
      }
    }

    if (input.associatedServiceIds !== undefined || input.baseServiceId !== undefined) {
      await syncProductHardwareServices(
        tx,
        updated.id,
        input.baseServiceId,
        input.associatedServiceIds,
      );
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_FULL_PRODUCT',
      entityType: 'Product',
      entityId: updated.id,
      after: {
        name: updated.name,
        isHardware: updated.isHardware,
        hasComodato: updated.hasComodato,
        active: updated.active,
        priceAmount: input.priceAmount,
        companyId: input.companyId,
        repassAmount: input.repassAmount,
      },
    });

    return updated;
  });
}
