import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { requestNonKhromaEquipmentInputSchema } from '@/modules/contracts/non-khroma-equipment-schemas';
import { NON_KHROMA_TECHNICAL_REQUIREMENT } from '@/modules/contracts/domain/third-party-hardware';
import { canHardwareReceiveServices } from '@/modules/contracts/domain/hardware-service-eligibility-rules';
import { assertIntegratorScope } from './integrator-scope-guard';
import { lockConsumerAccount } from './consumer-crm-service';
import { createNonKhromaLinkedServices } from './non-khroma-linked-services';
import { resolveOrPersistAccountTermMonths } from './account-term-persist';

/**
 * Vincula um equipamento Não Khroma (próprio do cliente, sem comodato e sem
 * cobrança de hardware) diretamente na conta do cliente com serviços Khroma,
 * sem inserir registro na tabela global `products`.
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
    await lockConsumerAccount(tx, account.id);

    const now = new Date();
    const termMonths = await resolveOrPersistAccountTermMonths(tx, account.id, input.contractTermMonths);
    const trimmedSerial = input.serialNumber.trim();
    const createdHost = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: null,
        isThirdPartyHardware: true,
        thirdPartyCategory: input.thirdPartyCategory,
        thirdPartyName: input.name,
        thirdPartyManufacturer: input.manufacturer,
        description: `${input.installationLocation} — ${input.name}`.slice(0, 200),
        serialNumber: trimmedSerial,
        status: 'LIGADO',
        activationStatus: 'ATIVO',
        enabledAt: now,
      },
    });

    const eligibleForServices = canHardwareReceiveServices({
      isThirdPartyHardware: true,
      thirdPartyCategory: input.thirdPartyCategory,
    });
    if (!eligibleForServices && input.serviceIds.length > 0) {
      throw new ValidationError('Somente câmeras de terceiro podem receber serviços complementares.', {
        serviceIds: ['Remova os serviços para equipamentos que não são câmera.'],
      });
    }
    const linkedServices = eligibleForServices && input.serviceIds.length > 0
      ? await createNonKhromaLinkedServices(tx, {
          organizationId: session.organizationId,
          accountId: account.id,
          parentAssetId: createdHost.id,
          equipmentName: input.name,
          serialNumber: trimmedSerial,
          serviceIds: input.serviceIds,
          now,
          contractTermMonths: termMonths,
        })
      : [];

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_NON_KHROMA_EQUIPMENT',
      entityType: 'ContractItem',
      entityId: createdHost.id,
      after: {
        thirdPartyName: input.name,
        thirdPartyManufacturer: input.manufacturer,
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

    return {
      equipmentName: `${input.name} (${input.manufacturer})`,
      contractItem: createdHost,
      serviceCount: linkedServices.length,
    };
  });
}
