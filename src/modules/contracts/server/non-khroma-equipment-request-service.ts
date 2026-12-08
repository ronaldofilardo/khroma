import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { requestNonKhromaEquipmentInputSchema } from '@/modules/contracts/non-khroma-equipment-schemas';
import { NON_KHROMA_TECHNICAL_REQUIREMENT } from '@/modules/contracts/domain/third-party-hardware';
import { assertIntegratorScope } from './integrator-scope-guard';
import { buildHomologationProductCode } from './non-khroma-product-code';
import { createNonKhromaLinkedServices } from './non-khroma-linked-services';

/**
 * Vincula um equipamento Não Khroma (próprio do cliente, sem comodato e sem
 * cobrança de hardware) com múltiplos serviços Khroma prontos para ativação,
 * sem necessidade de aprovação pelo Suporte ou Gestor.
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
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');

    const now = new Date();
    const code = await buildHomologationProductCode(tx, input.manufacturer, input.suggestedCode);
    const product = await tx.product.create({
      data: {
        code,
        name: `${input.name} (${input.manufacturer})`,
        description:
          input.description?.trim() ||
          `Equipamento próprio do cliente (${input.manufacturer}). ${NON_KHROMA_TECHNICAL_REQUIREMENT}`,
        active: true,
        isHardware: true,
        hasComodato: false,
        comodatoMonths: null,
      },
    });

    const trimmedSerial = input.serialNumber?.trim() || null;
    const createdHost = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: product.id,
        description: `${input.installationLocation} — ${input.name}`.slice(0, 200),
        serialNumber: trimmedSerial,
        status: 'LIGADO',
        activationStatus: 'ATIVO',
        enabledAt: now,
      },
    });

    const linkedServices = await createNonKhromaLinkedServices(tx, {
      organizationId: session.organizationId,
      accountId: account.id,
      parentAssetId: createdHost.id,
      equipmentName: input.name,
      serialNumber: trimmedSerial,
      serviceIds: input.serviceIds,
      now,
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_NON_KHROMA_EQUIPMENT',
      entityType: 'Product',
      entityId: product.id,
      after: {
        productId: product.id,
        code: product.code,
        name: product.name,
        manufacturer: input.manufacturer,
        consumerAccountId: account.id,
        contractItemId: createdHost.id,
        serialNumber: createdHost.serialNumber,
        installationLocation: input.installationLocation,
        serviceIds: linkedServices.map((srv) => srv.id),
        serviceCount: linkedServices.length,
        technicalRequirementConfirmed: true,
        technicalRequirement: NON_KHROMA_TECHNICAL_REQUIREMENT,
      },
    });

    return { product, contractItem: createdHost, serviceCount: linkedServices.length };
  });
}
