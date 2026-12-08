import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { canResolveEquipmentRequest } from '../domain/request-rules';

export async function updateEquipmentRequestStatus(
  session: Session,
  input: {
    readonly requestId: string;
    readonly status: 'RECUSADO' | 'CANCELADO';
    readonly responseNotes?: string;
  },
) {
  assertAuthorized(session, 'equipment:request:manage');

  if (input.status !== 'RECUSADO' && input.status !== 'CANCELADO') {
    throw new Error('Atendimento só pode ser concluído via despacho físico de equipamentos.');
  }

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const existing = await tx.equipmentRequest.findUnique({
      where: { id: input.requestId },
      select: {
        id: true, destination: true, targetOrgId: true, requesterOrgId: true,
        status: true, originRequestId: true,
      },
    });
    if (!existing) throw new Error('Solicitação de equipamento não encontrada.');

    if (!canResolveEquipmentRequest(existing, session, input.status)) {
      throw new Error('Você não tem permissão para alterar o status desta solicitação.');
    }

    const updated = await tx.equipmentRequest.update({
      where: { id: input.requestId },
      data: {
        status: input.status,
        responseNotes: input.responseNotes?.trim() || null,
        resolvedAt: new Date(),
        updatedBy: session.userId,
      },
    });

    if (input.status === 'RECUSADO' && existing.originRequestId) {
      await tx.equipmentRequest.updateMany({
        where: { id: existing.originRequestId, status: 'ENCAMINHADO_SUPORTE' },
        data: {
          status: 'PENDENTE',
          resolvedAt: null,
          responseNotes: 'Solicitação ao Suporte Central recusada — reaberto para decisão do Gestor.',
          updatedBy: session.userId,
        },
      });
    }

    return updated;
  });
}
