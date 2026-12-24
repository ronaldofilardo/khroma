import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { validateEquipmentRequestInput } from '../domain/request-rules';
import { recordEquipmentAudit } from './equipment-audit';
import { lockEquipmentRequest } from './equipment-request-lock';
import { notifyEquipmentRequestEscalated } from './equipment-request-notifications';
import {
  assertGestorDistributorForEscalation,
  validateEscalationOrigin,
} from './equipment-request-escalation-guards';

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
  if (session.role !== 'GESTOR') {
    throw new ForbiddenError('Apenas o Gestor Distribuidor pode encaminhar faltantes ao Suporte Central.');
  }

  const validation = validateEquipmentRequestInput(input.quantity);
  if (!validation.valid) throw new ValidationError(validation.error ?? 'Encaminhamento inválido.');

  return executeTenantTransaction(session, 'equipment:request:manage', async (tx) => {
    const gestorName = await assertGestorDistributorForEscalation(tx, session);
    await lockEquipmentRequest(tx, input.originRequestId);
    const existing = await tx.equipmentRequest.findUnique({
      where: { id: input.originRequestId },
      select: {
        id: true, requestCode: true, destination: true, targetOrgId: true, requesterOrgId: true,
        productId: true, quantity: true, isKit: true, status: true,
        requesterOrg: { select: { name: true } },
        escalatedRequests: {
          where: { status: 'PENDENTE', deletedAt: null },
          select: { id: true, status: true, quantity: true, _count: { select: { fulfillments: true } } },
        },
        _count: { select: { fulfillments: true } },
      },
    });
    const valid = validateEscalationOrigin(existing, session, input.quantity, input.productId);
    const locked = await tx.equipmentRequest.updateMany({
      where: { id: valid.id, status: 'PENDENTE' },
      data: { status: 'ENCAMINHADO_SUPORTE', resolvedAt: null, responseNotes: 'Encaminhado ao Suporte Central Khroma', updatedBy: session.userId },
    });
    if (locked.count !== 1) throw new ConflictError('Esta solicitação já foi resolvida ou encaminhada.');

    const created = await tx.equipmentRequest.create({
      data: {
        requesterOrgId: session.organizationId, destination: 'SUPORTE_CENTRAL', targetOrgId: null,
        productId: input.productId, quantity: input.quantity, originRequestId: valid.id,
        notes: input.notes?.trim() || null, createdBy: session.userId,
      },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        kitCameraProduct: { select: { id: true, code: true, name: true } },
      },
    });
    await recordEquipmentAudit(tx, session, {
      action: 'ESCALATE_EQUIPMENT_REQUEST', entityType: 'EquipmentRequest', entityId: created.id,
      before: { originRequestId: valid.id, status: 'PENDENTE' }, after: { escalatedId: created.id, quantity: input.quantity },
    });
    const productLabel = created.product ? `${created.product.code} — ${created.product.name}` : undefined;
    await notifyEquipmentRequestEscalated(tx, {
      escalatedId: created.id, originRequestId: valid.id, requesterOrgId: valid.requesterOrgId,
      gestorOrgId: session.organizationId, quantity: input.quantity, actorId: session.userId,
      escalatedCode: created.requestCode, originRequestCode: valid.requestCode,
      gestorName, requesterName: valid.requesterOrg?.name, productLabel,
    });
    return created;
  });
}
