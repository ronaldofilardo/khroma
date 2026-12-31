import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from './integrator-scope';
import { emitConsumerCharge } from './consumer-charge-emission-service';
import { loadServiceOnlyAccount, pickUnbilledAccount } from './activation-charge-recompose';
import { collectBilledSets, type ActiveChargeSummary } from './activation-draft-sync';
import { CRM_APP_SERVICE_CODE, lockConsumerAccount, reconcileConsumerAccountCrmService } from '@/modules/contracts/server/consumer-crm-service';
import { assertCanTransitionActivation } from '@/modules/billing/domain/activation-status-rules';
import { assertAssetCanBeEnabled } from '@/modules/contracts/server/contract-item-enable-validation';
import { notifyFirstLicenseBoletoRequested } from './billing-activation-notifications';

const requestServiceBoletoSchema = z.object({
  consumerAccountId: z.string().uuid('Conta de cliente inválida.').optional(),
  contractItemIds: z.array(z.string().uuid()).min(1).optional(),
});

export async function requestServiceFirstBoleto(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'conta:manage');
  assertIntegratorScope(session);

  const parsed = requestServiceBoletoSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para solicitar boleto da 1ª licença.', parsed.error.flatten().fieldErrors);
  }
  const { contractItemIds } = parsed.data;
  if (!parsed.data.consumerAccountId && !contractItemIds) {
    throw new ValidationError('Informe a conta de cliente ou ao menos um serviço.');
  }

  return executeTenantTransaction(session, 'conta:manage', async (tx) => {
    const refAsset = !parsed.data.consumerAccountId && contractItemIds
      ? await tx.contractItem.findFirst({
          where: { id: contractItemIds[0], organizationId: session.organizationId, deletedAt: null },
          select: { consumerAccountId: true },
        })
      : null;
    const consumerAccountId = parsed.data.consumerAccountId ?? refAsset?.consumerAccountId ?? null;
    if (!consumerAccountId) throw new NotFoundError('Conta de cliente não encontrada.');

    const accountRow = await tx.consumerAccount.findFirst({
      where: { id: consumerAccountId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true },
    });
    if (accountRow === null) throw new NotFoundError('Conta de cliente não encontrada.');

    await lockConsumerAccount(tx, consumerAccountId);
    const candidates = await tx.contractItem.findMany({
      where: {
        consumerAccountId,
        organizationId: session.organizationId,
        deletedAt: null,
        status: 'DESLIGADO',
        replacedByItemId: null,
        ...(contractItemIds ? { id: { in: contractItemIds } } : {}),
        product: { is: { isHardware: false, active: true, deletedAt: null, code: { not: CRM_APP_SERVICE_CODE } } },
      },
      include: { product: { select: { id: true, code: true, active: true, isHardware: true } } },
    });
    if (candidates.length === 0) {
      throw new ConflictError('Nenhum serviço elegível aguardando solicitação da 1ª licença.');
    }

    const now = new Date();
    for (const candidate of candidates) {
      await assertAssetCanBeEnabled(tx, candidate, 'LIGADO');
      assertCanTransitionActivation(candidate.activationStatus, 'AGUARDANDO_PAGAMENTO');
      await tx.contractItem.update({
        where: { id: candidate.id },
        data: { status: 'LIGADO', enabledAt: now, disabledAt: null, activationStatus: 'AGUARDANDO_PAGAMENTO' },
      });
    }

    await reconcileConsumerAccountCrmService(tx, session, consumerAccountId, now);
    const serviceAccount = await loadServiceOnlyAccount(tx, session.organizationId, consumerAccountId, now);
    if (!serviceAccount) throw new ConflictError('Nenhum serviço com preço vigente disponível para emitir boleto.');

    const activeCharges = (await tx.charge.findMany({
      where: { consumerAccountId, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null, status: { notIn: ['CANCELADA', 'ESTORNADA'] } },
      select: { id: true, status: true, boletoSentAt: true, split: true },
    })) as ActiveChargeSummary[];
    const { billedSet } = await collectBilledSets(tx, activeCharges, serviceAccount, undefined);
    const unbilled = pickUnbilledAccount(serviceAccount, billedSet);
    if (!unbilled) throw new ConflictError('Os serviços selecionados já possuem boleto da 1ª licença em aberto.');

    const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const charge = await emitConsumerCharge(tx, {
      session, account: unbilled, period, sequence: 1, firstPaymentAt: null, now,
      source: 'SOLICITACAO_ATIVACAO', split: 'SERVICO',
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'REQUEST_SERVICE_FIRST_BOLETO',
      entityType: 'Charge',
      entityId: charge.id,
      after: { consumerAccountId, serviceCount: candidates.length, totalAmount: charge.totalAmount },
    });
    await notifyFirstLicenseBoletoRequested(tx, { chargeId: charge.id, consumerAccountId, actorId: session.userId, organizationId: session.organizationId });
    return { chargeId: charge.id, serviceCount: candidates.length, totalAmount: charge.totalAmount };
  });
}
