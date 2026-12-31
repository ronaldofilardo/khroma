import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { emitNotificationInTx } from '@/modules/notifications/server/notification-emitter';
import type { Session } from '@/server/session';
import { buildSignedXeqmateEnvelope, resolveContractTargetCodes } from './xeqmate-envelope-builder';

const toggleSignalSchema = z.object({
  consumerAccountId: z.string().uuid('Cliente inválido.'),
  decision: z.enum(['RELEASE', 'CUT']),
});

type RawActiveRow = {
  readonly contract_item_id: string;
  readonly organization_id: string;
  readonly consumer_account_id: string;
  readonly account_name: string;
  readonly serial_number: string | null;
  readonly is_third_party_hardware: boolean;
  readonly product_code: string | null;
  readonly product_is_hardware: boolean;
  readonly parent_serial_number: string | null;
  readonly parent_is_third_party: boolean;
  readonly parent_product_code: string | null;
  readonly has_open_block: boolean;
};

function toTargetCodes(row: RawActiveRow) {
  return resolveContractTargetCodes({
    serialNumber: row.serial_number,
    isThirdPartyHardware: row.is_third_party_hardware,
    product: row.product_code ? { code: row.product_code, isHardware: row.product_is_hardware } : null,
    parentItem: row.parent_product_code || row.parent_serial_number
      ? { serialNumber: row.parent_serial_number, isThirdPartyHardware: row.parent_is_third_party, product: row.parent_product_code ? { code: row.parent_product_code } : null }
      : null,
  });
}

export async function toggleProcessorAccountSignal(
  session: Session,
  rawInput: unknown,
): Promise<{ readonly emittedCount: number; readonly consumerAccountId: string; readonly decision: 'RELEASE' | 'CUT' }> {
  assertAuthorized(session, 'processor:signal:toggle');
  if (session.role !== 'PROCESSADOR') throw new ForbiddenError('Ação exclusiva do perfil Processador.');

  const parsed = toggleSignalSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos para alternar o sinal.', parsed.error.flatten().fieldErrors);

  const { consumerAccountId, decision } = parsed.data;
  const isRelease = decision === 'RELEASE';
  const trigger = isRelease ? 'PROCESSOR_SIMULATED_RELEASE' : 'PROCESSOR_SIMULATED_CUT';
  const status = isRelease ? 'ACTIVE' : 'SERVICE_REVOKED';
  const reason = isRelease
    ? 'Sinal liberado manualmente pelo Processador (XEQMATE — simulação).'
    : 'Sinal cortado manualmente pelo Processador (XEQMATE — simulação).';

  return executeTenantTransaction(session, 'processor:signal:toggle', async (tx) => {
    if (typeof tx.$executeRaw === 'function') {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${consumerAccountId}))`;
    }
    const activeRows = await tx.$queryRaw<RawActiveRow[]>`SELECT * FROM public.list_processor_account_active_items(${consumerAccountId}::uuid)`;
    const firstRow = activeRows[0];
    if (!firstRow) throw new ConflictError('Não é possível alternar o sinal para cliente sem licenças ativas.');
    if (isRelease && firstRow.has_open_block) {
      throw new ConflictError('Cliente ou integrador com atraso/bloqueio financeiro ativo — regularize antes de liberar o sinal.');
    }

    const eventType = isRelease ? 'LICENSE_GRANTED' : 'LICENSE_REVOKED';
    for (const row of activeRows) {
      const envelope = buildSignedXeqmateEnvelope({
        trigger, contractItemId: row.contract_item_id, consumerAccountId: row.consumer_account_id,
        ...toTargetCodes(row), authorized: isRelease, status, reason,
      });
      await tx.outboxEvent.create({
        data: { eventType, targetSystem: 'XEQMATE', payload: envelope as unknown as Prisma.InputJsonValue, status: 'PENDING' },
      });
    }

    await recordAudit(tx, session.userId, firstRow.organization_id, {
      action: isRelease ? 'PROCESSOR_TOGGLE_SIGNAL_ON' : 'PROCESSOR_TOGGLE_SIGNAL_OFF',
      entityType: 'ConsumerAccount', entityId: consumerAccountId,
      after: { decision, emittedCount: activeRows.length, accountName: firstRow.account_name },
    });
    await emitNotificationInTx(tx, {
      targetOrganizationId: firstRow.organization_id, type: 'LICENSE_STATUS_CHANGED',
      title: isRelease ? 'Sinal liberado pelo Processador' : 'Sinal cortado pelo Processador',
      body: `${firstRow.account_name}: ${isRelease ? 'sinal operacional liberado pela XEQMATE.' : 'sinal operacional cortado pela XEQMATE.'}`,
      href: `/painel/consumidores/${consumerAccountId}`, entityType: 'ConsumerAccount', entityId: consumerAccountId,
      dedupeKey: `processor:signal:${consumerAccountId}:${decision}`, actorId: session.userId,
    });
    return { emittedCount: activeRows.length, consumerAccountId, decision };
  });
}
