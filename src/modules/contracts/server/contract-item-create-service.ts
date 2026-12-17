import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createContractItemInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import { isKhromaTrackedHardware, markInventoryInstalled } from './contract-inventory-sync';
import { loadContractProductForCreation } from './contract-item-creation-rules';
import { assertAccountHasEquipmentForStandaloneService, assertHardwareCompatibleServices, assertParentItemValid } from './contract-item-parent-validation';
import { createLinkedServices } from './contract-item-linked-services-service';
import { resolveOrPersistAccountTermMonths } from './account-term-persist';

/**
 * Cria um ativo vinculado à conta (fato gerador da licença), auditado.
 * Sempre nasce DESLIGADO: a ligação acontece só pelo toggle, que dispara a
 * solicitação da 1ª licença (Etapa 1 do fluxo manual).
 */
export async function createContractItem(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = createContractItemInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para ativo.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: input.consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (account === null) throw new NotFoundError('Conta de consumidor não encontrada.');
    await lockConsumerAccount(tx, account.id);

    const product = await loadContractProductForCreation(tx, input.productId);

    const trimmedSn = input.serialNumber?.trim() || null;
    await assertHardwareSerialAvailable(tx, product, trimmedSn, session.organizationId);

    const now = new Date();
    const termMonths = await resolveOrPersistAccountTermMonths(tx, account.id, input.contractTermMonths);

    await assertAccountHasEquipmentForStandaloneService(
      tx,
      product,
      input.parentItemId,
      account.id,
    );
    await assertHardwareCompatibleServices(tx, product, input.serviceIds);
    await assertParentItemValid(tx, product, input.parentItemId, account.id);

    if (trimmedSn) {
      await markInventoryInstalled(tx, {
        serialNumber: trimmedSn,
        organizationId: session.organizationId,
        consumerAccountId: input.consumerAccountId,
        tracked: isKhromaTrackedHardware(product),
        now,
      });
    }

    const asset = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: product.id,
        parentItemId: input.parentItemId ?? null,
        description: input.description,
        serialNumber: trimmedSn,
        status: 'DESLIGADO',
        activationStatus: 'DESATIVADO',
        enabledAt: null,
        disabledAt: now,
      },
    });

    await createLinkedServices(
      tx,
      session,
      account,
      { id: product.id, name: product.name, isHardware: product.isHardware },
      asset,
      trimmedSn,
      input.serviceIds,
      now,
      termMonths,
    );

    await reconcileConsumerAccountCrmService(tx, session, account.id, now);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_CONTRACT_ASSET',
      entityType: 'ContractItem',
      entityId: asset.id,
      after: {
        consumerAccountId: account.id,
        productCode: product.code,
        description: asset.description,
        serialNumber: asset.serialNumber,
        status: asset.status,
      },
    });

    return asset;
  });
}
