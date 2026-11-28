import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  assertCanDispatchToIntegrator,
  validateReceiptTransition,
} from '../domain/custody-rules';
import { calculateRequestFulfillment } from '../domain/request-fulfillment-rules';

export async function dispatchHardwareFromGestor(
  session: Session,
  input: {
    readonly serialNumbers: readonly string[];
    readonly integratorOrgId: string;
    readonly requestId?: string;
  },
) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const integrator = await tx.organization.findUnique({
      where: { id: input.integratorOrgId },
      select: { id: true, isDistributor: true, managerId: true },
    });
    if (!integrator) throw new Error('Integrador de destino não encontrado.');
    assertCanDispatchToIntegrator(integrator, session.organizationId);

    const updateResult = await tx.equipmentInventory.updateMany({
      where: {
        serialNumber: { in: [...input.serialNumbers] },
        distributorOrgId: session.organizationId,
        status: 'ESTOQUE_GESTOR',
      },
      data: { assignedOrgId: input.integratorOrgId, status: 'EM_TRANSITO_INTEGRADOR' },
    });

    if (input.requestId) {
      const request = await tx.equipmentRequest.findUnique({
        where: { id: input.requestId },
        select: { id: true, quantity: true, responseNotes: true },
      });
      if (request) {
        const outcome = calculateRequestFulfillment(
          request.quantity,
          input.serialNumbers.length,
          input.serialNumbers.join(', '),
          request.responseNotes,
        );
        await tx.equipmentRequest.update({
          where: { id: input.requestId },
          data: {
            status: outcome.nextStatus,
            quantity: outcome.isPartial ? outcome.remainingQuantity : request.quantity,
            responseNotes: outcome.note,
            resolvedAt: outcome.isPartial ? null : new Date(),
            updatedBy: session.userId,
          },
        });
      }
    }

    return updateResult;
  });
}

export async function confirmHardwareReceipt(
  session: Session,
  serialNumbers: readonly string[],
  stage: 'GESTOR' | 'INTEGRADOR',
) {
  assertAuthorized(session, 'config:read');

  return executeTenantTransaction(session, 'config:read', async (tx) => {
    const records = await tx.equipmentInventory.findMany({
      where: { serialNumber: { in: [...serialNumbers] } },
      select: { serialNumber: true, status: true, distributorOrgId: true, assignedOrgId: true },
    });

    const validSerials = records.filter((record) => {
      const isOwner = stage === 'GESTOR'
        ? record.distributorOrgId === session.organizationId
        : record.assignedOrgId === session.organizationId;
      return isOwner && validateReceiptTransition(record.status, stage).valid;
    }).map((record) => record.serialNumber);

    if (validSerials.length === 0) return { count: 0 };
    const nextStatus = stage === 'GESTOR' ? 'ESTOQUE_GESTOR' : 'CONSIGNADO_INTEGRADOR';

    return tx.equipmentInventory.updateMany({
      where: { serialNumber: { in: validSerials } },
      data: { status: nextStatus },
    });
  });
}

export { returnHardwareToGestor } from './equipment-return-service';
