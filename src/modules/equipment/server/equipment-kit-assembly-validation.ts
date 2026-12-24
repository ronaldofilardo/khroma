import type { Prisma } from '@prisma/client';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { validateKitAssembly } from '../domain/kit-rules';
import { assertCanDispatchToIntegrator } from '../domain/custody-rules';
import { lockEquipmentRequest } from './equipment-request-lock';
import { assertKitRequestRules } from './equipment-kit-request-rules';
import type { KitAssemblyInput } from './equipment-kit-assembly-types';

export type { KitAssemblyInput };

async function validateKitRequest(
  tx: Prisma.TransactionClient,
  session: Session,
  input: KitAssemblyInput,
  parentProductId: string,
) {
  if (!input.requestId) return null;
  await lockEquipmentRequest(tx, input.requestId);
  const req = await tx.equipmentRequest.findUnique({
    where: { id: input.requestId },
    select: {
      id: true, destination: true, targetOrgId: true, requesterOrgId: true,
      productId: true, quantity: true, status: true, responseNotes: true,
      isKit: true, kitCamerasCount: true, kitCameraProductId: true,
      _count: { select: { fulfillments: true } },
    },
  });
  if (!req) throw new NotFoundError('Solicitação de kit não encontrada.');
  const remaining = assertKitRequestRules(req, session, input, parentProductId);
  return { ...req, remaining };
}

export async function validateKitAssemblyContext(
  tx: Prisma.TransactionClient,
  session: Session,
  input: KitAssemblyInput,
) {
  const parent = await tx.equipmentInventory.findUnique({
    where: { serialNumber: input.parentSerial.trim() },
    select: { id: true, serialNumber: true, productId: true, status: true, distributorOrgId: true, parentInventoryId: true },
  });
  if (!parent) throw new NotFoundError(`Equipamento principal S/N ${input.parentSerial} não encontrado.`);
  if (parent.parentInventoryId) throw new ConflictError('O equipamento selecionado já é componente de outro equipamento.');
  if (session.role !== 'SUPORTE' && parent.distributorOrgId !== session.organizationId) {
    throw new ForbiddenError('O equipamento selecionado não pertence ao estoque deste distribuidor.');
  }

  const assemblyCheck = validateKitAssembly({
    parentSerial: parent.serialNumber,
    componentSerials: input.componentSerials,
    parentStatus: parent.status,
    parentDistributorId: parent.distributorOrgId,
  });
  if (!assemblyCheck.valid) throw new ValidationError(assemblyCheck.error ?? 'Montagem de kit inválida.');

  const integrator = await tx.organization.findUnique({
    where: { id: input.integratorOrgId },
    select: { id: true, isDistributor: true, managerId: true },
  });
  if (!integrator) throw new NotFoundError('Integrador de destino não encontrado.');
  if (session.role !== 'SUPORTE') assertCanDispatchToIntegrator(integrator, session.organizationId);

  const pendingRequest = await validateKitRequest(tx, session, input, parent.productId);
  return { parent, pendingRequest };
}
