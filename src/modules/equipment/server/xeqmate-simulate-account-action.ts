'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authenticateRequest } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { translateErrorMessage } from '@/lib/error-translator';
import { emitXeqmateSignalsForItems } from './xeqmate-signal-emitter';

const simulateAccountSchema = z.object({
  consumerAccountId: z.string().uuid('Cliente inválido.'),
  decision: z.enum(['RELEASE', 'CUT']),
});

function revalidateSignalRoutes(accountId: string): void {
  for (const path of ['/painel/processador', '/painel/simulador', '/painel/consumidores', `/painel/consumidores/${accountId}`, '/painel/integradores', '/painel/carteira-consumidores', '/painel/gestores']) {
    revalidatePath(path);
  }
}

export async function simulateAccountXeqmateSignalAction(formData: FormData): Promise<{ ok: boolean; message: string }> {
  try {
    const session = await authenticateRequest();
    assertAuthorized(session, 'equipment:signal:simulate');
    if (session.scope !== 'SUPORTE') throw new ForbiddenError('Ação exclusiva do SUPORTE.');

    const parsed = simulateAccountSchema.safeParse({ consumerAccountId: formData.get('consumerAccountId'), decision: formData.get('decision') });
    if (!parsed.success) return { ok: false, message: 'Dados inválidos para simular sinal.' };

    const isRelease = parsed.data.decision === 'RELEASE';
    const trigger = isRelease ? 'SUPPORT_SIMULATED_RELEASE' : 'SUPPORT_SIMULATED_CUT';
    const status = isRelease ? 'ACTIVE' : 'SERVICE_REVOKED';
    const reason = isRelease ? 'Sinal lógico liberado manualmente pelo SUPORTE (simulação).' : 'Corte lógico simulado manualmente pelo SUPORTE.';

    await executeTenantTransaction(session, 'equipment:signal:simulate', async (tx) => {
      if (typeof tx.$executeRaw === 'function') await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${parsed.data.consumerAccountId}))`;
      const account = await tx.consumerAccount.findFirst({ where: { id: parsed.data.consumerAccountId, deletedAt: null }, select: { id: true, organizationId: true, name: true } });
      if (!account) throw new NotFoundError('Cliente final não encontrado.');

      const linked = await tx.contractItem.findMany({ where: { consumerAccountId: account.id, status: 'LIGADO', activationStatus: 'ATIVO', deletedAt: null }, select: { id: true } });
      if (linked.length === 0) throw new ConflictError('Não é possível simular sinal para cliente sem licenças ativas.');

      if (isRelease && tx.accessBlock && typeof tx.accessBlock.findFirst === 'function') {
        const openBlock = await tx.accessBlock.findFirst({ where: { organizationId: account.organizationId, endedAt: null, OR: [{ scope: 'INTEGRADOR' }, { scope: 'CONTA', consumerAccountId: account.id }] }, select: { id: true } });
        const overdueComodato = typeof tx.comodatoInstallment?.findFirst === 'function'
          ? await tx.comodatoInstallment.findFirst({ where: { organizationId: account.organizationId, status: 'VENCIDA', comodatoCharge: { consumerAccountId: account.id, deletedAt: null } }, select: { id: true } })
          : null;
        if (openBlock || overdueComodato) {
          throw new ConflictError('Conta ou integrador com bloqueio financeiro ativo — regularize o pagamento antes de liberar o sinal.');
        }
      }

      const emittedCount = await emitXeqmateSignalsForItems(tx, { contractItemIds: linked.map((row) => row.id), trigger, authorized: isRelease, status, reason });
      await recordAudit(tx, session.userId, account.organizationId, {
        action: isRelease ? 'SIMULATE_XEQMATE_RELEASE' : 'SIMULATE_XEQMATE_CUT',
        entityType: 'ConsumerAccount', entityId: account.id,
        after: { decision: parsed.data.decision, emittedCount, accountName: account.name },
      });
    });

    revalidateSignalRoutes(parsed.data.consumerAccountId);
    return { ok: true, message: isRelease ? 'Sinal XEQMATE liberado para o cliente.' : 'Corte de sinal XEQMATE simulado.' };
  } catch (error) {
    return { ok: false, message: translateErrorMessage(error) };
  }
}
