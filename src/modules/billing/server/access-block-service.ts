import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { emitXeqmateSignalsForScope } from '@/modules/equipment/server/xeqmate-signal-emitter';
import { syncContractItemsToActive, syncContractItemsToBlocked } from './access-block-activation-sync';
import { notifyAccessBlockChanged } from './billing-asaas-notifications';

/** Escopo e motivo de um bloqueio de acesso em aberto (D-21). */
type AccessBlockInput = {
  readonly scope: 'CONTA' | 'INTEGRADOR';
  readonly consumerAccountId: string | null;
  readonly reason: string;
};

/** Abre um bloqueio de acesso se ainda não houver um em aberto para o escopo. */
export async function openBlock(
  tx: TenantTransaction,
  organizationId: string,
  input: AccessBlockInput,
): Promise<void> {
  const open = await tx.accessBlock.findFirst({
    where: {
      organizationId,
      scope: input.scope,
      consumerAccountId: input.consumerAccountId,
      endedAt: null,
    },
    select: { id: true },
  });
  if (open !== null) return;

  const created = await tx.accessBlock.create({
    data: {
      organizationId,
      scope: input.scope,
      consumerAccountId: input.consumerAccountId,
      reason: input.reason,
    },
  });

  if (input.scope === 'CONTA' && input.consumerAccountId !== null) {
    await syncContractItemsToBlocked(tx, organizationId, input.consumerAccountId, input.reason);
  }

  await recordAudit(tx, null, organizationId, {
    action: 'BLOCK_ACCESS',
    entityType: 'AccessBlock',
    entityId: created.id,
    after: { scope: input.scope, consumerAccountId: input.consumerAccountId, reason: input.reason },
  });
  await emitXeqmateSignalsForScope(tx, {
    organizationId, consumerAccountId: input.consumerAccountId, trigger: 'ACCESS_BLOCKED',
    authorized: false, status: input.scope === 'INTEGRADOR' ? 'INTEGRATOR_DEFAULT' : 'CONSUMER_DEFAULT', reason: input.reason,
  });
  await notifyAccessBlockChanged(tx, { organizationId, scope: input.scope, consumerAccountId: input.consumerAccountId, blocked: true });
}

/** Encerra os bloqueios em aberto do escopo e audita a liberação; devolve a contagem. */
export async function releaseBlocks(
  tx: TenantTransaction,
  organizationId: string,
  input: AccessBlockInput,
): Promise<number> {
  const open = await tx.accessBlock.findMany({
    where: {
      organizationId,
      scope: input.scope,
      consumerAccountId: input.consumerAccountId,
      endedAt: null,
    },
  });
  const now = new Date();
  for (const block of open) {
    await tx.accessBlock.update({
      where: { id: block.id, organizationId },
      data: { endedAt: now },
    });
    await recordAudit(tx, null, organizationId, {
      action: 'RELEASE_ACCESS',
      entityType: 'AccessBlock',
      entityId: block.id,
      before: { endedAt: null, reason: block.reason },
      after: { endedAt: now, reason: input.reason },
    });
  }

  if (input.scope === 'CONTA' && input.consumerAccountId !== null) {
    await syncContractItemsToActive(tx, organizationId, input.consumerAccountId, input.reason);
  }
  if (open.length > 0) {
    await emitXeqmateSignalsForScope(tx, {
      organizationId, consumerAccountId: input.consumerAccountId, trigger: 'ACCESS_RELEASED',
      authorized: true, status: 'ACTIVE', reason: input.reason,
    });
    await notifyAccessBlockChanged(tx, { organizationId, scope: input.scope, consumerAccountId: input.consumerAccountId, blocked: false });
  }

  return open.length;
}
