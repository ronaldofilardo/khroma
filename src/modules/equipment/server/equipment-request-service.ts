import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  canResolveEquipmentRequest,
  resolveEquipmentRequestDestination,
  validateEquipmentRequestInput,
} from '../domain/request-rules';

export async function createEquipmentRequest(
  session: Session,
  input: { readonly productId: string; readonly quantity: number; readonly notes?: string },
) {
  assertAuthorized(session, 'config:read');

  const validation = validateEquipmentRequestInput(input.quantity);
  if (!validation.valid) throw new Error(validation.error);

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
        notes: input.notes?.trim() || null,
        createdBy: session.userId,
      },
      include: { product: { select: { id: true, code: true, name: true } } },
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
