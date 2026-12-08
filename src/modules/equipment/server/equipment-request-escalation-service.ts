import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  canResolveEquipmentRequest,
  validateEquipmentRequestInput,
} from '../domain/request-rules';

type EscalateRequestInput = {
  readonly originRequestId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly notes?: string;
};

/**
 * Encaminha uma solicitação de integrador (Seção 4) ao Suporte Central (Seção 5),
 * criando o novo pedido com vínculo `originRequestId` e marcando o pedido
 * original como `ENCAMINHADO_SUPORTE` na mesma transação atômica.
 */
export async function escalateEquipmentRequestToSuporte(
  session: Session,
  input: EscalateRequestInput,
) {
  assertAuthorized(session, 'equipment:request:manage');

  const validation = validateEquipmentRequestInput(input.quantity);
  if (!validation.valid) throw new Error(validation.error);

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const existing = await tx.equipmentRequest.findUnique({
      where: { id: input.originRequestId },
      select: {
        id: true,
        destination: true,
        targetOrgId: true,
        requesterOrgId: true,
        status: true,
      },
    });
    if (!existing) throw new Error('Solicitação de origem não encontrada.');
    if (existing.status !== 'PENDENTE') {
      throw new Error('Esta solicitação já foi resolvida ou encaminhada.');
    }
    if (!canResolveEquipmentRequest(existing, session, 'ATENDIDO')) {
      throw new Error('Você não tem permissão para encaminhar esta solicitação.');
    }

    const escalated = await tx.equipmentRequest.create({
      data: {
        requesterOrgId: session.organizationId,
        destination: 'SUPORTE_CENTRAL',
        targetOrgId: null,
        productId: input.productId,
        quantity: input.quantity,
        originRequestId: existing.id,
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        comboCameraProduct: { select: { id: true, code: true, name: true } },
      },
    });

    await tx.equipmentRequest.update({
      where: { id: existing.id },
      data: {
        status: 'ENCAMINHADO_SUPORTE',
        resolvedAt: new Date(),
        responseNotes: 'Encaminhado ao Suporte Central Khroma',
        updatedBy: session.userId,
      },
    });

    return escalated;
  });
}
