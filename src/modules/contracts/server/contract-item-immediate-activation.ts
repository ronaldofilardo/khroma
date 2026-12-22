import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertCanTransitionActivation } from '@/modules/billing/domain/activation-status-rules';
import { lockAccountCommercialTermsOnCommitment } from '@/modules/billing/server/commercial-terms-commitment';
import { ensureActivationChargeInTx } from '@/modules/billing/server/activation-charge-tx-service';
import { ensureStandaloneHardwareComodatoInTx } from '@/modules/billing/server/standalone-hardware-comodato-service';
import { lockConsumerAccount, reconcileConsumerAccountCrmService } from './consumer-crm-service';
import { assertAssetCanBeEnabled } from './contract-item-enable-validation';
import { assertHardwareHasActiveServiceOrCharge } from './contract-item-hardware-activation-guard';
import { syncInventoryActivationStatus } from './contract-inventory-activation-sync';
import { assertIntegratorScope } from './integrator-scope-guard';

/**
 * Ativa em 1 clique o ativo recém-vinculado e seus serviços filhos elegíveis,
 * já após o upsert de margem do integrador, emitindo/recomputando a 1ª licença.
 */
export async function activateCreatedAssetBundle(
  session: Session,
  input: { readonly consumerAccountId: string; readonly assetId: string },
): Promise<{ readonly enabledCount: number; readonly activationChargeId: string | null }> {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    await lockConsumerAccount(tx, input.consumerAccountId);
    const records = await tx.contractItem.findMany({
      where: {
        consumerAccountId: input.consumerAccountId,
        organizationId: session.organizationId,
        deletedAt: null,
        replacedByItemId: null,
        status: 'DESLIGADO',
        OR: [{ id: input.assetId }, { parentItemId: input.assetId }],
      },
      include: {
        product: { select: { id: true, code: true, name: true, isHardware: true, hardwareCategory: true, hasComodato: true, active: true, licensePrices: true } },
        parentItem: { select: { serialNumber: true } },
      },
    });
    const ordered = [...records].sort((left, right) => Number(Boolean(right.product?.isHardware)) - Number(Boolean(left.product?.isHardware)));
    if (ordered.length === 0) return { enabledCount: 0, activationChargeId: null };

    const now = new Date();
    for (const candidate of ordered) {
      await assertAssetCanBeEnabled(tx, candidate, 'LIGADO');
      assertCanTransitionActivation(candidate.activationStatus, 'AGUARDANDO_PAGAMENTO');
      await tx.contractItem.update({
        where: { id: candidate.id },
        data: { status: 'LIGADO', enabledAt: now, disabledAt: null, activationStatus: 'AGUARDANDO_PAGAMENTO' },
      });
      if (!candidate.parentItemId && candidate.serialNumber) {
        await syncInventoryActivationStatus(tx, session.organizationId, candidate.serialNumber, 'AGUARDANDO_PAGAMENTO');
      }
      await recordAudit(tx, session.userId, session.organizationId, {
        action: 'ENABLE_CONTRACT_ASSET',
        entityType: 'ContractItem',
        entityId: candidate.id,
        before: { status: candidate.status, activationStatus: candidate.activationStatus },
        after: { status: 'LIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO', viaImmediateActivation: true, at: now },
      });
    }

    await lockAccountCommercialTermsOnCommitment(tx, session, input.consumerAccountId, 'ACTIVATION');
    await reconcileConsumerAccountCrmService(tx, session, input.consumerAccountId, now);
    const activationChargeId = await ensureActivationChargeInTx(tx, session, input.consumerAccountId, now);

    const rootHardware = ordered.find((entry) => entry.id === input.assetId && Boolean(entry.product?.isHardware));
    if (rootHardware) {
      await ensureStandaloneHardwareComodatoInTx(tx, { session, consumerAccountId: input.consumerAccountId, assetIds: [rootHardware.id], now });
      await assertHardwareHasActiveServiceOrCharge(tx, {
        organizationId: session.organizationId, consumerAccountId: input.consumerAccountId,
        assetId: rootHardware.id, equipmentKitId: rootHardware.equipmentKitId, activationChargeId,
        isHardware: rootHardware.product?.isHardware, hardwareCategory: rootHardware.product?.hardwareCategory,
        isThirdPartyHardware: rootHardware.isThirdPartyHardware, thirdPartyCategory: rootHardware.thirdPartyCategory,
      });
    }
    return { enabledCount: ordered.length, activationChargeId };
  });
}
