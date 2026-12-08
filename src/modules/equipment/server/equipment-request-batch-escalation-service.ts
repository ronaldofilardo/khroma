import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { canResolveEquipmentRequest } from '../domain/request-rules';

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

type LoadedOriginRequest = {
  readonly id: string;
  readonly destination: string;
  readonly targetOrgId: string | null;
  readonly requesterOrgId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly isKit: boolean;
  readonly status: string;
  readonly requesterOrg: { readonly name: string } | null;
  readonly _count: { readonly fulfillments: number };
};

function validateOriginRow(existing: LoadedOriginRequest | undefined, requestedQty: number, session: Session): LoadedOriginRequest {
  if (!existing) throw new Error('Solicitação de origem não encontrada.');
  if (existing.isKit) throw new Error('Solicitações de kit não podem ser encaminhadas diretamente.');
  if (!canResolveEquipmentRequest(existing, session, 'ATENDIDO')) {
    throw new Error('Você não tem permissão para encaminhar esta solicitação.');
  }
  const remaining = Math.max(0, existing.quantity - existing._count.fulfillments);
  if (requestedQty > remaining) {
    throw new Error('A quantidade encaminhada excede o saldo pendente da solicitação.');
  }
  return existing;
}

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
    const origins = await tx.equipmentRequest.findMany({
      where: { id: { in: originIds } },
      select: {
        id: true, destination: true, targetOrgId: true, requesterOrgId: true,
        productId: true, quantity: true, isKit: true, status: true,
        requesterOrg: { select: { name: true } },
        _count: { select: { fulfillments: true } },
      },
    });
    const byId = new Map(origins.map((origin) => [origin.id, origin]));
    const now = new Date();
    let totalUnits = 0;

    for (const entry of entries) {
      const valid = validateOriginRow(byId.get(entry.originRequestId), entry.quantity, session);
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
      await tx.equipmentRequest.create({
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
      totalUnits += entry.quantity;
    }

    return { escalatedCount: entries.length, totalUnits };
  });
}
