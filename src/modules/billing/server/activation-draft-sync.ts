import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { FaturableAccount } from './faturable';
import { resolveBilledContractItemIds } from './charge-contract-items-resolver';
import { cancelComodatoDraftsForActivationChargeInTx } from './activation-comodato-sync';
import {
  loadServiceOnlyAccount,
  pickUnbilledAccount,
  recomposeDraftActivationCharge,
} from './activation-charge-recompose';

export type ActiveChargeSummary = {
  readonly id: string;
  readonly status: string;
  readonly boletoSentAt: Date | null;
  readonly split: string;
};

export function findOpenServiceDraft(
  charges: readonly ActiveChargeSummary[],
): ActiveChargeSummary | undefined {
  return charges.find(
    (charge) => charge.status === 'EMITIDA' && charge.boletoSentAt === null && charge.split === 'SERVICO',
  );
}

/**
 * Coleta itens já cobertos por cobranças ativas. Itens reativados
 * (`AGUARDANDO_PAGAMENTO`) que só aparecem em cobranças `PAGA` anteriores
 * são excluídos para permitir nova cobrança de ativação.
 */
export async function collectBilledSets(
  tx: TenantTransaction,
  activeCharges: readonly ActiveChargeSummary[],
  serviceAccount: FaturableAccount,
  openDraftId: string | undefined,
): Promise<{ billedSet: Set<string>; billedByOtherCharges: Set<string> }> {
  const pendingIds = new Set(
    serviceAccount.items
      .filter((entry) => entry.activationStatus === 'AGUARDANDO_PAGAMENTO')
      .map((entry) => entry.id),
  );
  const billedSet = new Set<string>();
  const billedByOtherCharges = new Set<string>();

  for (const charge of activeCharges) {
    const ids = await resolveBilledContractItemIds(tx, charge.id);
    for (const id of ids) {
      if (charge.status === 'PAGA' && pendingIds.has(id)) continue;
      billedSet.add(id);
      if (charge.id !== openDraftId) billedByOtherCharges.add(id);
    }
  }
  return { billedSet, billedByOtherCharges };
}

/**
 * Sincroniza o rascunho aberto (`SERVICO` sem boleto) ao desligar um serviço:
 * recompõe com os serviços restantes ou cancela o rascunho se ficar vazio.
 */
export async function syncDraftActivationOnDisableInTx(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  now: Date,
): Promise<string | null> {
  if (typeof tx.charge?.findMany !== 'function' || typeof tx.consumerAccount?.findFirst !== 'function') {
    return null;
  }
  const foundCharges = await tx.charge.findMany({
    where: { consumerAccountId, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null, status: { notIn: ['CANCELADA', 'ESTORNADA'] } },
    select: { id: true, status: true, boletoSentAt: true, split: true },
    orderBy: { createdAt: 'desc' },
  });
  const activeCharges = Array.isArray(foundCharges) ? (foundCharges as ActiveChargeSummary[]) : [];
  const openDraft = findOpenServiceDraft(activeCharges);
  if (!openDraft) return null;

  const serviceAccount = await loadServiceOnlyAccount(tx, session.organizationId, consumerAccountId, now);
  if (serviceAccount) {
    const { billedByOtherCharges } = await collectBilledSets(tx, activeCharges, serviceAccount, openDraft.id);
    const draftAccount = pickUnbilledAccount(serviceAccount, billedByOtherCharges);
    if (draftAccount) {
      return recomposeDraftActivationCharge(tx, { session, chargeId: openDraft.id, serviceAccount: draftAccount, now });
    }
  }

  await tx.charge.update({
    where: { id: openDraft.id, organizationId: session.organizationId },
    data: { status: 'CANCELADA' },
  });
  await cancelComodatoDraftsForActivationChargeInTx(tx, openDraft.id);
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'CANCEL_EMPTY_ACTIVATION_DRAFT',
    entityType: 'Charge',
    entityId: openDraft.id,
    before: { status: openDraft.status },
    after: { status: 'CANCELADA', consumerAccountId, at: now },
  });
  return null;
}
