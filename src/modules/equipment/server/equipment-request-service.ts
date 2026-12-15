import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  resolveEquipmentRequestDestination,
  validateEquipmentRequestInput,
} from '../domain/request-rules';
import { validateKitRequestInput } from '../domain/kit-request-rules';
import { emitComodatoChargeInTx } from '@/modules/billing/server/comodato-charge-service';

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
    throw new Error('O Suporte Central não solicita remessa para si mesmo.');
  }

  const validation = validateEquipmentRequestInput(input.quantity);
  if (!validation.valid) throw new Error(validation.error);

  const kitValidation = validateKitRequestInput({
    isKit: Boolean(input.isKit),
    kitCamerasCount: input.kitCamerasCount,
    consumerAccountId: input.consumerAccountId,
    kitCameraProductId: input.kitCameraProductId,
  });
  if (!kitValidation.valid) throw new Error(kitValidation.error);

  return executeTenantTransaction(session, 'equipment:request', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: {
        id: true,
        isDistributor: true,
        managerId: true,
        manager: { select: { id: true, name: true, isDistributor: true } },
      },
    });
    if (!org) throw new Error('Organização solicitante não encontrada.');
    if (session.role === 'GESTOR' && !org.isDistributor) {
      throw new Error('Apenas o Gestor Distribuidor pode solicitar reposição de equipamentos ao Suporte Central.');
    }

    const routing = resolveEquipmentRequestDestination(org);
    if (input.isKit && routing.destination === 'SUPORTE_CENTRAL') {
      throw new Error(
        'Solicitações de kit estão disponíveis apenas via Gestor Distribuidor. Solicite o equipamento e as câmeras separadamente ao Suporte Central.',
      );
    }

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
        consumerAccountId: input.isKit ? input.consumerAccountId : null,
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        kitCameraProduct: { select: { id: true, code: true, name: true } },
      },
    });
    if (!org.isDistributor) {
      await emitComodatoChargeInTx(tx, {
        payerOrgId: session.organizationId,
        managerId: org.managerId,
        equipmentRequestId: created.id,
        productId: input.productId,
        quantity: input.quantity,
        actorId: session.userId,
      });
    }
    return created;
  });
}

export { updateEquipmentRequestStatus } from './equipment-request-status-service';
