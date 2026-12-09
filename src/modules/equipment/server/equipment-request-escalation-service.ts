import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  canResolveEquipmentRequest,
  validateEquipmentRequestInput,
} from '../domain/request-rules';
import { recordEquipmentAudit } from './equipment-audit';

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
        productId: true,
        quantity: true,
        isKit: true,
        status: true,
        _count: { select: { fulfillments: true } },
      },
    });
    if (!existing) throw new Error('Solicitação de origem não encontrada.');
    if (existing.status !== 'PENDENTE') {
      throw new Error('Esta solicitação já foi resolvida ou encaminhada.');
    }
    if (existing.destination === 'SUPORTE_CENTRAL') {
      throw new Error('Solicitações já destinadas ao Suporte Central não podem ser encaminhadas.');
    }
    if (existing.isKit) {
      throw new Error('Solicitações de kit não podem ser encaminhadas diretamente.');
    }
    if (input.productId !== existing.productId) {
      throw new Error('O produto encaminhado deve ser o mesmo da solicitação de origem.');
    }
    const remaining = Math.max(0, existing.quantity - (existing._count?.fulfillments ?? 0));
    if (input.quantity > remaining) {
      throw new Error('A quantidade encaminhada excede o saldo pendente da solicitação.');
    }
    if (!canResolveEquipmentRequest(existing, session, 'ATENDIDO')) {
      throw new Error('Você não tem permissão para encaminhar esta solicitação.');
    }

    const locked = await tx.equipmentRequest.updateMany({
      where: { id: existing.id, status: 'PENDENTE' },
      data: {
        status: 'ENCAMINHADO_SUPORTE',
        resolvedAt: new Date(),
        responseNotes: 'Encaminhado ao Suporte Central Khroma',
        updatedBy: session.userId,
      },
    });
    if (locked.count !== 1) {
      throw new Error('Esta solicitação já foi resolvida ou encaminhada.');
    }

    const created = await tx.equipmentRequest.create({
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
        kitCameraProduct: { select: { id: true, code: true, name: true } },
      },
    });
    await recordEquipmentAudit(tx, session, {
      action: 'ESCALATE_EQUIPMENT_REQUEST',
      entityType: 'EquipmentRequest',
      entityId: created.id,
      before: { originRequestId: existing.id, status: 'PENDENTE' },
      after: { escalatedId: created.id, quantity: input.quantity },
    });
    return created;
  });
}
