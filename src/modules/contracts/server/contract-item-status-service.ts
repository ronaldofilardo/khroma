import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { ActivationStatus } from '@prisma/client';
import { assertCanTransitionActivation } from '@/modules/billing/domain/activation-status-rules';
import { lockAccountCommercialTermsOnCommitment } from '@/modules/billing/server/commercial-terms-commitment';
import { ensureActivationChargeInTx } from '@/modules/billing/server/activation-charge-tx-service';
import { syncDraftActivationOnDisableInTx } from '@/modules/billing/server/activation-draft-sync';
import { ensureStandaloneHardwareComodatoInTx } from '@/modules/billing/server/standalone-hardware-comodato-service';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { assertAssetCanBeEnabled } from './contract-item-enable-validation';
import { assertHardwareHasActiveServiceOrCharge } from './contract-item-hardware-activation-guard';
import { assertAssetStatusToggleable } from './contract-item-status-guards';
import { setAssetStatusInputSchema } from '@/modules/contracts/contract-item-schemas';
import { assertIntegratorScope } from './integrator-scope-guard';
import { syncInventoryActivationStatus } from './contract-inventory-activation-sync';
import { emitXeqmateSignalsForItems } from '@/modules/equipment/server/xeqmate-signal-emitter';

async function lockAndLoadContractItem(
  tx: Parameters<typeof lockConsumerAccount>[0],
  itemId: string,
  organizationId: string,
) {
  const query = {
    where: { id: itemId, organizationId, deletedAt: null },
    include: {
      product: { select: { id: true, code: true, name: true, isHardware: true, hardwareCategory: true, hasComodato: true, active: true, licensePrices: true } },
      parentItem: { select: { serialNumber: true } },
      consumerAccount: { select: { contractTermMonths: true } },
    },
  } as const;
  const probe = await tx.contractItem.findFirst(query);
  if (probe === null) return null;
  await lockConsumerAccount(tx, probe.consumerAccountId);
  return (await tx.contractItem.findFirst(query)) ?? probe;
}

/** Liga/desliga o licenciamento do ativo e sincroniza a 1ª licença na mesma transação. */
export async function setAssetStatus(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = setAssetStatusInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para licença.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const asset = await lockAndLoadContractItem(tx, input.itemId, session.organizationId);

    assertAssetStatusToggleable(asset, input.status, asset?.consumerAccount?.contractTermMonths ?? 24);
    await assertAssetCanBeEnabled(tx, asset, input.status);

    const now = new Date();
    const nextActivationStatus: ActivationStatus = input.status === 'LIGADO' ? 'AGUARDANDO_PAGAMENTO' : 'DESATIVADO';
    assertCanTransitionActivation(asset.activationStatus, nextActivationStatus);

    const updated = await tx.contractItem.update({
      where: { id: asset.id },
      data: input.status === 'LIGADO'
        ? { status: 'LIGADO', enabledAt: now, disabledAt: null, activationStatus: nextActivationStatus }
        : { status: 'DESLIGADO', disabledAt: now, activationStatus: nextActivationStatus },
    });
    if (!asset.parentItemId) {
      await syncInventoryActivationStatus(tx, session.organizationId, asset.serialNumber ?? null, nextActivationStatus);
    }
    if (input.status === 'LIGADO') {
      await lockAccountCommercialTermsOnCommitment(tx, session, asset.consumerAccountId, 'ACTIVATION');
    }
    await reconcileConsumerAccountCrmService(tx, session, asset.consumerAccountId, now);
    const activationChargeId = input.status === 'LIGADO'
      ? await ensureActivationChargeInTx(tx, session, asset.consumerAccountId, now)
      : await syncDraftActivationOnDisableInTx(tx, session, asset.consumerAccountId, now);

    if (input.status === 'LIGADO' && asset.product.isHardware) {
      await ensureStandaloneHardwareComodatoInTx(tx, { session, consumerAccountId: asset.consumerAccountId, assetIds: [asset.id], now });
      await assertHardwareHasActiveServiceOrCharge(tx, {
        organizationId: session.organizationId, consumerAccountId: asset.consumerAccountId,
        assetId: asset.id, equipmentKitId: asset.equipmentKitId, activationChargeId,
        isHardware: asset.product.isHardware, hardwareCategory: asset.product.hardwareCategory,
        isThirdPartyHardware: asset.isThirdPartyHardware, thirdPartyCategory: asset.thirdPartyCategory,
      });
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: input.status === 'LIGADO' ? 'ENABLE_CONTRACT_ASSET' : 'DISABLE_CONTRACT_ASSET',
      entityType: 'ContractItem', entityId: asset.id,
      before: { status: asset.status, activationStatus: asset.activationStatus },
      after: { status: updated.status, activationStatus: updated.activationStatus, productCode: asset.product.code, activationChargeId, at: now },
    });
    if (input.status === 'DESLIGADO') {
      await emitXeqmateSignalsForItems(tx, { contractItemIds: [asset.id], trigger: 'MANUALLY_DISABLED', authorized: false, status: 'MANUALLY_DISABLED', reason: 'Serviço desabilitado manualmente pelo integrador.' });
    }
    return { ...updated, activationChargeId };
  });
}
