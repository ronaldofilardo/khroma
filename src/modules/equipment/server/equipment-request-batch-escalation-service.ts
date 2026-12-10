import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { recordEquipmentAudit } from './equipment-audit';
import {
  assertGestorDistributorForEscalation,
  validateEscalationOrigin,
} from './equipment-request-escalation-guards';

const batchEscalateSchema = z.object({
  entries: z
    .array(
      z.object({
        originRequestId: z.string().uuid('Solicitação de origem inválida.'),
        quantity: z.number().int().min(1).max(100),
        notes: z.string().trim().max(500).optional(),
      }),
    )
    .min(1, 'Nenhuma solicitação faltante selecionada.')
    .max(50, 'Limite de 50 solicitações por envio em lote.')
    .refine(
      (entries) => new Set(entries.map((entry) => entry.originRequestId)).size === entries.length,
      { message: 'Há solicitações duplicadas no envio em lote.' },
    ),
});

/** Encaminha em lote atômico as solicitações faltantes do Gestor ao Suporte Central. */
export async function escalateMissingRequestsToSuporte(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'equipment:request:manage');
  if (session.role !== 'GESTOR') {
    throw new Error('Apenas o Gestor Distribuidor pode encaminhar faltantes ao Suporte Central.');
  }
  const parsed = batchEscalateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? 'Dados inválidos para encaminhamento.');
  }
  const { entries } = parsed.data;
  const originIds = entries.map((entry) => entry.originRequestId);

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    await assertGestorDistributorForEscalation(tx, session);
    const origins = await tx.equipmentRequest.findMany({
      where: { id: { in: originIds } },
      select: {
        id: true, requestCode: true, destination: true, targetOrgId: true, requesterOrgId: true,
        productId: true, quantity: true, isKit: true, status: true,
        requesterOrg: { select: { name: true } },
        _count: { select: { fulfillments: true } },
      },
    });
    const byId = new Map(origins.map((origin) => [origin.id, origin]));
    const now = new Date();
    let totalUnits = 0;

    for (const entry of entries) {
      const valid = validateEscalationOrigin(byId.get(entry.originRequestId), session, entry.quantity);
      const locked = await tx.equipmentRequest.updateMany({
        where: { id: valid.id, status: 'PENDENTE' },
        data: {
          status: 'ENCAMINHADO_SUPORTE',
          resolvedAt: now,
          responseNotes: 'Encaminhado ao Suporte Central Khroma',
          updatedBy: session.userId,
        },
      });
      if (locked.count !== 1) {
        throw new Error('Conflito de concorrência: uma solicitação já foi encaminhada ou resolvida.');
      }
      const created = await tx.equipmentRequest.create({
        data: {
          requesterOrgId: session.organizationId,
          destination: 'SUPORTE_CENTRAL',
          targetOrgId: null,
          productId: valid.productId,
          quantity: entry.quantity,
          originRequestId: valid.id,
          notes: entry.notes?.trim() || `Reposição para atender solicitação de ${valid.requesterOrg?.name ?? 'Integrador'}`,
          createdBy: session.userId,
        },
      });
      await recordEquipmentAudit(tx, session, {
        action: 'ESCALATE_EQUIPMENT_REQUEST_BATCH',
        entityType: 'EquipmentRequest',
        entityId: created.id,
        before: { originRequestId: valid.id, status: 'PENDENTE' },
        after: { escalatedId: created.id, quantity: entry.quantity },
      });
      totalUnits += entry.quantity;
    }

    return { escalatedCount: entries.length, totalUnits };
  });
}
