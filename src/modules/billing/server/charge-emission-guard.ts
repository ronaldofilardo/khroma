import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError } from '@/server/errors';
import { lockConsumerAccount } from '@/modules/contracts/server/consumer-crm-service';
import type { ChargeSplitKind } from '@/modules/billing/domain/charge-split';

/**
 * Serializa a emissão de cobrança por conta e impede cobranças ativas
 * duplicadas no mesmo (conta, período, split) sob concorrência (TOCTOU).
 */
export async function lockAndAssertNoActiveCharge(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly consumerAccountId: string;
    readonly period: string;
    readonly split: ChargeSplitKind;
    readonly source: 'PAINEL_FINANCEIRO' | 'SOLICITACAO_ATIVACAO';
  },
): Promise<void> {
  await lockConsumerAccount(tx, params.consumerAccountId);
  if (params.source === 'SOLICITACAO_ATIVACAO' && params.split === 'SERVICO') {
    return;
  }
  const existing = await tx.charge.findFirst({
    where: {
      organizationId: params.organizationId,
      consumerAccountId: params.consumerAccountId,
      period: params.period,
      split: params.split,
      deletedAt: null,
      status: { in: ['EMITIDA', 'VENCIDA', 'PAGA'] },
      channel: { not: 'INTEGRADOR_ASAAS' },
    },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictError(`Já existe cobrança ativa para o período ${params.period}.`);
  }
}
