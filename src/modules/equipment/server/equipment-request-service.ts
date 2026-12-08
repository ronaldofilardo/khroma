import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  resolveEquipmentRequestDestination,
  validateEquipmentRequestInput,
} from '../domain/request-rules';
import { validateComboRequestInput } from '../domain/combo-request-rules';

type CreateEquipmentRequestInput = {
  readonly productId: string;
  readonly quantity: number;
  readonly notes?: string;
  readonly isCombo?: boolean;
  readonly comboCamerasCount?: number;
  readonly comboCameraProductId?: string;
  readonly consumerAccountId?: string;
};

export async function createEquipmentRequest(
  session: Session,
  input: CreateEquipmentRequestInput,
) {
  assertAuthorized(session, 'equipment:request');

  const validation = validateEquipmentRequestInput(input.quantity);
  if (!validation.valid) throw new Error(validation.error);

  const comboValidation = validateComboRequestInput({
    isCombo: Boolean(input.isCombo),
    comboCamerasCount: input.comboCamerasCount,
    consumerAccountId: input.consumerAccountId,
    comboCameraProductId: input.comboCameraProductId,
  });
  if (!comboValidation.valid) throw new Error(comboValidation.error);

  return executeTenantTransaction(session, 'equipment:request', async (tx) => {
    const org = await tx.organization.findUnique({
      where: { id: session.organizationId },
      select: {
        id: true,
        managerId: true,
        manager: { select: { id: true, name: true, isDistributor: true } },
      },
    });
    if (!org) throw new Error('Organização solicitante não encontrada.');

    const routing = resolveEquipmentRequestDestination(org);

    return tx.equipmentRequest.create({
      data: {
        requesterOrgId: session.organizationId,
        destination: routing.destination,
        targetOrgId: routing.targetOrgId,
        productId: input.productId,
        quantity: input.quantity,
        isCombo: Boolean(input.isCombo),
        comboCamerasCount: input.isCombo ? input.comboCamerasCount : null,
        comboCameraProductId: input.isCombo ? input.comboCameraProductId : null,
        consumerAccountId: input.isCombo ? input.consumerAccountId : null,
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
      include: {
        product: { select: { id: true, code: true, name: true } },
        consumerAccount: { select: { id: true, name: true } },
        comboCameraProduct: { select: { id: true, code: true, name: true } },
      },
    });
  });
}

export { updateEquipmentRequestStatus } from './equipment-request-status-service';
