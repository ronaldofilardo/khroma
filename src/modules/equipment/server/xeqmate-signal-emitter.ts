import type { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { EntitlementSignalStatus, EntitlementTrigger } from '../domain/entitlement-types';
import {
  buildSignedXeqmateEnvelope,
  resolveContractTargetCodes,
} from './xeqmate-envelope-builder';

type EmitForItemsParams = {
  readonly contractItemIds: readonly string[];
  readonly trigger: EntitlementTrigger;
  readonly authorized: boolean;
  readonly status: EntitlementSignalStatus;
  readonly reason: string;
};

type EmitForScopeParams = {
  readonly organizationId: string;
  readonly consumerAccountId: string | null;
  readonly trigger: EntitlementTrigger;
  readonly authorized: boolean;
  readonly status: EntitlementSignalStatus;
  readonly reason: string;
  readonly excludeItemIds?: readonly string[];
};

const CONTRACT_TARGET_SELECT = {
  id: true,
  consumerAccountId: true,
  serialNumber: true,
  isThirdPartyHardware: true,
  product: { select: { code: true, isHardware: true } },
  parentItem: {
    select: {
      serialNumber: true,
      isThirdPartyHardware: true,
      product: { select: { code: true } },
    },
  },
} as const;

function hasOutboxSupport(tx: TenantTransaction): boolean {
  return Boolean(tx.outboxEvent && typeof tx.outboxEvent.create === 'function');
}

export async function emitXeqmateSignalsForItems(
  tx: TenantTransaction,
  params: EmitForItemsParams,
): Promise<number> {
  if (params.contractItemIds.length === 0 || !hasOutboxSupport(tx)) return 0;
  if (!tx.contractItem || typeof tx.contractItem.findMany !== 'function') return 0;

  const records = await tx.contractItem.findMany({
    where: { id: { in: [...params.contractItemIds] }, deletedAt: null },
    select: CONTRACT_TARGET_SELECT,
  });
  if (!Array.isArray(records) || records.length === 0) return 0;

  const eventType = params.authorized ? 'LICENSE_GRANTED' : 'LICENSE_REVOKED';
  for (const record of records) {
    const target = resolveContractTargetCodes(record);
    const envelope = buildSignedXeqmateEnvelope({
      trigger: params.trigger,
      contractItemId: record.id,
      consumerAccountId: record.consumerAccountId,
      ...target,
      authorized: params.authorized,
      status: params.status,
      reason: params.reason,
    });
    await tx.outboxEvent.create({
      data: {
        eventType,
        targetSystem: 'XEQMATE',
        payload: envelope as unknown as Prisma.InputJsonValue,
        status: 'PENDING',
      },
    });
  }
  return records.length;
}

export async function emitXeqmateSignalsForScope(
  tx: TenantTransaction,
  params: EmitForScopeParams,
): Promise<number> {
  if (!hasOutboxSupport(tx) || !tx.contractItem || typeof tx.contractItem.findMany !== 'function') {
    return 0;
  }

  const excluded = params.excludeItemIds ?? [];
  const whereClause: Prisma.ContractItemWhereInput = {
    organizationId: params.organizationId,
    status: 'LIGADO',
    deletedAt: null,
    ...(params.authorized ? { activationStatus: 'ATIVO' } : {}),
    ...(params.consumerAccountId !== null ? { consumerAccountId: params.consumerAccountId } : {}),
    ...(excluded.length > 0 ? { id: { notIn: [...excluded] } } : {}),
  };

  const records = await tx.contractItem.findMany({ where: whereClause, select: { id: true } });
  if (!Array.isArray(records) || records.length === 0) return 0;

  return emitXeqmateSignalsForItems(tx, {
    contractItemIds: records.map((entry) => entry.id),
    trigger: params.trigger,
    authorized: params.authorized,
    status: params.status,
    reason: params.reason,
  });
}
