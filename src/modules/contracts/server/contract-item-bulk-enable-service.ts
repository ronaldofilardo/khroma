import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { selectBulkEnableCandidates } from '@/modules/contracts/domain/bulk-enable-rules';
import { lockAccountCommercialTermsOnCommitment } from '@/modules/billing/server/commercial-terms-commitment';
import { ensureActivationChargeInTx } from '@/modules/billing/server/activation-charge-tx-service';
import { ensureStandaloneHardwareComodatoInTx } from '@/modules/billing/server/standalone-hardware-comodato-service';
import { enableAllAccountAssetsInputSchema } from '@/modules/contracts/contract-item-schemas';
import {
  lockConsumerAccount,
  reconcileConsumerAccountCrmService,
} from './consumer-crm-service';
import { assertIntegratorScope } from './integrator-scope-guard';
import {
  applyBulkAssetEnable,
  loadAccountBulkCandidates,
} from './bulk-enable-persistence';

/**
 * Ativa em lote todas as licenças elegíveis da conta do consumidor.
 * Hardware é habilitado antes dos serviços dependentes; itens sem S/N,
 * sem preço vigente, com produto inativo ou BLOQUEADO são ignorados.
 */
export async function enableAllAccountAssets(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = enableAllAccountAssetsInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para ativação em lote.', parsed.error.flatten().fieldErrors);
  }
  const { consumerAccountId } = parsed.data;

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const account = await tx.consumerAccount.findFirst({
      where: { id: consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (account === null) {
      throw new NotFoundError('Conta de consumidor não encontrada.');
    }

    await lockConsumerAccount(tx, consumerAccountId);
    const now = new Date();
    const candidates = await loadAccountBulkCandidates(tx, consumerAccountId, session.organizationId, now);
    const { eligible, skippedCount } = selectBulkEnableCandidates(candidates);

    if (eligible.length === 0) {
      throw new ValidationError('Nenhuma licença elegível para ativar nesta conta.');
    }

    await applyBulkAssetEnable(tx, session, eligible, now);
    await lockAccountCommercialTermsOnCommitment(tx, session, consumerAccountId, 'ACTIVATION');
    await reconcileConsumerAccountCrmService(tx, session, consumerAccountId, now);
    const activationChargeId = await ensureActivationChargeInTx(tx, session, consumerAccountId, now);
    await ensureStandaloneHardwareComodatoInTx(tx, { session, consumerAccountId, now });

    return { enabledCount: eligible.length, skippedCount, activationChargeId };
  });
}
