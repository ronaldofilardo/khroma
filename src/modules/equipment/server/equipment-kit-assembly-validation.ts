import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { validateKitAssembly } from '../domain/kit-rules';
import { assertCanDispatchToIntegrator } from '../domain/custody-rules';

export type KitAssemblyInput = {
  readonly parentSerial: string;
  readonly componentSerials: readonly string[];
  readonly integratorOrgId: string;
  readonly requestId?: string;
  readonly consumerAccountId?: string;
};

async function validateKitRequest(
  tx: Prisma.TransactionClient,
  session: Session,
  input: KitAssemblyInput,
  parentProductId: string,
) {
  if (!input.requestId) return null;
  const req = await tx.equipmentRequest.findUnique({
    where: { id: input.requestId },
    select: {
      id: true, destination: true, targetOrgId: true, requesterOrgId: true,
      productId: true, status: true, isKit: true, kitCamerasCount: true, kitCameraProductId: true,
    },
  });
  if (!req) throw new Error('Solicitação de kit não encontrada.');
  if (req.status !== 'PENDENTE') throw new Error('Apenas solicitações pendentes podem ser montadas.');
  const wrongTarget = req.destination !== 'GESTOR_DISTRIBUIDOR' || (session.role !== 'SUPORTE' && req.targetOrgId !== session.organizationId);
  if (wrongTarget) throw new Error('Solicitação não pertence à carteira deste distribuidor.');
  if (req.requesterOrgId !== input.integratorOrgId) {
    throw new Error('O integrador selecionado não é o solicitante deste kit.');
  }
  if (!req.isKit) throw new Error('A solicitação vinculada não é um kit.');
  if (req.productId !== parentProductId) {
    throw new Error('O equipamento principal selecionado não corresponde ao produto solicitado.');
  }
  if (req.kitCamerasCount && input.componentSerials.length !== req.kitCamerasCount) {
    throw new Error(`Selecione exatamente ${req.kitCamerasCount} câmera(s) para este kit.`);
  }
  return req;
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
  if (!parent) throw new Error(`Equipamento principal S/N ${input.parentSerial} não encontrado.`);
  if (parent.parentInventoryId) throw new Error('O equipamento selecionado já é componente de outro equipamento.');
  if (session.role !== 'SUPORTE' && parent.distributorOrgId !== session.organizationId) {
    throw new Error('O equipamento selecionado não pertence ao estoque deste distribuidor.');
  }

  const assemblyCheck = validateKitAssembly({
    parentSerial: parent.serialNumber,
    componentSerials: input.componentSerials,
    parentStatus: parent.status,
    parentDistributorId: parent.distributorOrgId,
  });
  if (!assemblyCheck.valid) throw new Error(assemblyCheck.error);

  const integrator = await tx.organization.findUnique({
    where: { id: input.integratorOrgId },
    select: { id: true, isDistributor: true, managerId: true },
  });
  if (!integrator) throw new Error('Integrador de destino não encontrado.');
  if (session.role !== 'SUPORTE') assertCanDispatchToIntegrator(integrator, session.organizationId);

  const pendingRequest = await validateKitRequest(tx, session, input, parent.productId);
  return { parent, pendingRequest };
}
