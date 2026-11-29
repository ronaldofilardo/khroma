import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { createContractItemInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import { loadContractProductForCreation } from './contract-item-creation-rules';
import { assertAccountHasEquipmentForStandaloneService, assertHardwareCompatibleServices, assertParentItemValid } from './contract-item-parent-validation';
import { createLinkedServices } from './contract-item-linked-services-service';

/** Cria um ativo vinculado à conta (fato gerador da licença), auditado. */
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

    const product = await loadContractProductForCreation(tx, input.productId);

    const trimmedSn = input.serialNumber?.trim() || null;
    await assertHardwareSerialAvailable(tx, product, trimmedSn, session.organizationId);

    if (trimmedSn && tx.equipmentInventory) {
      await tx.equipmentInventory.updateMany({
        where: { serialNumber: trimmedSn, assignedOrgId: session.organizationId },
        data: { currentConsumerAccountId: input.consumerAccountId, status: 'INSTALADO', installedAt: new Date() },
      });
    }

    const isLigado = input.status === 'LIGADO';
    const now = new Date();
    const currentPrice = findCurrentLicensePrice(product.licensePrices, now);
    if (isLigado && currentPrice === null) {
      throw new ValidationError(
        `O equipamento "${product.name}" não possui preço de licença vigente cadastrado pelo Suporte e não pode ser habilitado no momento.`,
        { productId: ['Produto sem preço de licença vigente no catálogo.'] },
      );
    }

    await assertAccountHasEquipmentForStandaloneService(
      tx,
      product,
      input.parentItemId,
      account.id,
    );
    await assertHardwareCompatibleServices(tx, product, input.serviceIds);
    await assertParentItemValid(tx, product, input.parentItemId, account.id, input.status);

    const asset = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: product.id,
        parentItemId: input.parentItemId ?? null,
        description: input.description,
        serialNumber: trimmedSn,
        status: isLigado ? 'LIGADO' : 'DESLIGADO',
        enabledAt: isLigado ? now : null,
        disabledAt: isLigado ? null : now,
      },
    });

    await createLinkedServices(
      tx,
      session,
      account,
      product,
      asset,
      trimmedSn,
      input.serviceIds,
      isLigado,
      now,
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
