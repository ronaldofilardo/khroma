import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  canResolveEquipmentRequest,
  resolveEquipmentRequestDestination,
  validateEquipmentRequestInput,
} from '../domain/request-rules';
import { validateComboRequestInput } from '../domain/combo-request-rules';

export type CreateEquipmentRequestInput = {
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
  assertAuthorized(session, 'config:read');

  const validation = validateEquipmentRequestInput(input.quantity);
  if (!validation.valid) throw new Error(validation.error);

  const comboValidation = validateComboRequestInput({
    isCombo: Boolean(input.isCombo),
    comboCamerasCount: input.comboCamerasCount,
    consumerAccountId: input.consumerAccountId,
    comboCameraProductId: input.comboCameraProductId,
  });
  if (!comboValidation.valid) throw new Error(comboValidation.error);

  return executeTenantTransaction(session, 'config:read', async (tx) => {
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

export async function updateEquipmentRequestStatus(
  session: Session,
  input: {
    readonly requestId: string;
    readonly status: 'ATENDIDO' | 'RECUSADO' | 'CANCELADO';
    readonly responseNotes?: string;
  },
) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const existing = await tx.equipmentRequest.findUnique({
      where: { id: input.requestId },
      select: { id: true, destination: true, targetOrgId: true, requesterOrgId: true, status: true },
    });
    if (!existing) throw new Error('Solicitação de equipamento não encontrada.');

    if (!canResolveEquipmentRequest(existing, session, input.status)) {
      throw new Error('Você não tem permissão para alterar o status desta solicitação.');
    }

    return tx.equipmentRequest.update({
      where: { id: input.requestId },
      data: {
        status: input.status,
        responseNotes: input.responseNotes?.trim() || null,
        resolvedAt: new Date(),
        updatedBy: session.userId,
      },
    });
  });
}
