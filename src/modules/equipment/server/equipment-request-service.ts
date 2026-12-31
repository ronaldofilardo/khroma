import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { lockAccountCommercialTermsOnCommitment } from '@/modules/billing/server/commercial-terms-commitment';
import { validateEquipmentRequestInput } from '../domain/request-rules';
import { validateKitRequestInput } from '../domain/kit-request-rules';
import { recordEquipmentAudit } from './equipment-audit';
import { validateEquipmentRequestCreation } from './equipment-request-validation';
import { notifyEquipmentRequestCreated } from './equipment-request-notifications';

type CreateEquipmentRequestInput = {
  readonly productId: string;
  readonly quantity: number;
  readonly notes?: string;
  readonly isKit?: boolean;
  readonly kitCamerasCount?: number;
  readonly kitCameraProductId?: string;
  readonly consumerAccountId?: string;
};

export async function createEquipmentRequest(
  session: Session,
  input: CreateEquipmentRequestInput,
) {
  assertAuthorized(session, 'equipment:request');
  if (session.role === 'SUPORTE') {
    throw new ForbiddenError('O Suporte Central não solicita remessa para si mesmo.');
  }

  const validation = validateEquipmentRequestInput(input.quantity);
  if (!validation.valid) throw new ValidationError(validation.error ?? 'Quantidade inválida.');

  const kitValidation = validateKitRequestInput({
    isKit: Boolean(input.isKit),
    productId: input.productId,
    kitCamerasCount: input.kitCamerasCount,
    consumerAccountId: input.consumerAccountId,
    kitCameraProductId: input.kitCameraProductId,
  });
  if (!kitValidation.valid) throw new ValidationError(kitValidation.error ?? 'Dados inválidos para kit.');

  return executeTenantTransaction(session, 'equipment:request', async (tx) => {
    const routing = await validateEquipmentRequestCreation(tx, session, input);
    const created = await tx.equipmentRequest.create({
      data: {
        requesterOrgId: session.organizationId,
        destination: routing.destination,
        targetOrgId: routing.targetOrgId,
        productId: input.productId,
        quantity: input.quantity,
        isKit: Boolean(input.isKit),
        kitCamerasCount: input.isKit ? input.kitCamerasCount : null,
        kitCameraProductId: input.isKit ? input.kitCameraProductId : null,
        consumerAccountId: input.consumerAccountId ?? null,
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        kitCameraProduct: { select: { id: true, code: true, name: true } },
      },
    });
    if (input.consumerAccountId) {
      await lockAccountCommercialTermsOnCommitment(tx, session, input.consumerAccountId, 'EQUIPMENT_REQUEST');
    }
    await recordEquipmentAudit(tx, session, {
      action: 'CREATE_EQUIPMENT_REQUEST',
      entityType: 'EquipmentRequest',
      entityId: created.id,
      after: { requestCode: created.requestCode, productId: created.productId, quantity: created.quantity, destination: routing.destination },
    });
    await notifyEquipmentRequestCreated(tx, {
      requestId: created.id, requestCode: created.requestCode,
      destination: routing.destination, targetOrgId: routing.targetOrgId,
      quantity: created.quantity, actorId: session.userId,
      requesterOrgId: session.organizationId, gestorOrgId: routing.managerId,
    });
    return created;
  });
}

export { updateEquipmentRequestStatus } from './equipment-request-status-service';
