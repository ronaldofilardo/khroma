import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { createFullProductInputSchema } from '@/modules/catalog/product-schemas';
import { assertHardwareComodatoPricing } from '@/modules/catalog/product-commercial-schema';
import { attachInitialPrice } from './product-price-sync-service';
import { attachInitialLink } from './product-company-link-sync-service';
import {
  attachActorParticipations,
  attachInitialParticipation,
} from './product-initial-participation-service';
import { syncProductHardwareServices } from './product-hardware-service-sync';

/**
 * Criação completa do produto (Sprint B, §6.1): produto + preço + vínculo +
 * repasses por ator em uma única transação auditada.
 */
export async function createFullProduct(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = createFullProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;
  assertHardwareComodatoPricing(input);

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findUnique({
      where: { code: input.code.toUpperCase() },
      select: { id: true },
    });
    if (existing !== null) {
      throw new ConflictError('Código de produto já cadastrado.');
    }

    const product = await tx.product.create({
      data: {
        code: input.code.toUpperCase(),
        name: input.name,
        description: input.description ?? null,
        isHardware: input.isHardware ?? false,
        hasComodato: input.hasComodato ?? false,
        comodatoMonths: input.comodatoMonths ?? null,
        ...(input.equipmentPrice !== undefined ? { equipmentPrice: input.equipmentPrice } : {}),
      },
    });

    await attachInitialPrice(tx, product.id, input);
    await attachInitialLink(tx, product.id, input);
    await attachInitialParticipation(tx, product.id, input);
    await attachActorParticipations(tx, product.id, input);

    if (
      input.isHardware &&
      (input.baseServiceId || (input.associatedServiceIds && input.associatedServiceIds.length > 0))
    ) {
      await syncProductHardwareServices(
        tx,
        product.id,
        input.baseServiceId,
        input.associatedServiceIds,
      );
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_FULL_PRODUCT',
      entityType: 'Product',
      entityId: product.id,
      after: {
        code: product.code,
        name: product.name,
        isHardware: product.isHardware,
        hasComodato: product.hasComodato,
        comodatoMonths: product.comodatoMonths,
      },
    });

    return product;
  });
}
