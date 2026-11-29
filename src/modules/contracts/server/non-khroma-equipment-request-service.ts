import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { requestNonKhromaEquipmentInputSchema } from '@/modules/contracts/non-khroma-equipment-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { buildHomologationProductCode } from './non-khroma-product-code';

/**
 * Integrador submete um novo equipamento Não Khroma (hardware de terceiros)
 * para homologação e precificação pelo SUPORTE.
 * O produto nasce inativo (active: false) e o item vinculado nasce DESLIGADO.
 */
export async function requestNonKhromaEquipment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = requestNonKhromaEquipmentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para equipamento Não Khroma.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: {
        id: input.consumerAccountId,
        organizationId: session.organizationId,
        deletedAt: null,
      },
      select: { id: true, name: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    const code = await buildHomologationProductCode(tx, input.manufacturer, input.suggestedCode);

    const product = await tx.product.create({
      data: {
        code,
        name: `${input.name} (${input.manufacturer})`,
        description:
          input.description?.trim() ||
          `Equipamento de terceiros enviado pelo integrador para homologação. Fabricante: ${input.manufacturer}`,
        active: false, // Inativo até aprovação e precificação do SUPORTE
        isHardware: true,
        hasComodato: false,
        comodatoMonths: null,
      },
    });

    const createdItem = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: product.id,
        description: `${input.installationLocation} — ${input.name} [Aguardando Homologação Suporte]`,
        serialNumber: input.serialNumber?.trim() || null,
        status: 'DESLIGADO',
        disabledAt: new Date(),
      },
    });

    if (input.serviceId) {
      const srv = await tx.product.findFirst({
        where: { id: input.serviceId, deletedAt: null },
        select: { id: true, code: true, name: true },
      });
      if (srv) {
        await tx.contractItem.create({
          data: {
            organizationId: session.organizationId,
            consumerAccountId: account.id,
            productId: srv.id,
            parentItemId: createdItem.id,
            description: `Serviço ${srv.name} (vinculado a ${input.name} S/N: ${input.serialNumber?.trim() || 'N/A'})`,
            status: 'DESLIGADO',
            disabledAt: new Date(),
          },
        });
      }
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'REQUEST_NON_KHROMA_EQUIPMENT_APPROVAL',
      entityType: 'Product',
      entityId: product.id,
      after: {
        productId: product.id,
        code: product.code,
        name: product.name,
        manufacturer: input.manufacturer,
        consumerAccountId: account.id,
        contractItemId: createdItem.id,
        serialNumber: createdItem.serialNumber,
        installationLocation: input.installationLocation,
      },
    });

    return { product, contractItem: createdItem };
  });
}
