import type { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { validateComboAssembly } from '../domain/combo-rules';
import { assertCanDispatchToIntegrator } from '../domain/custody-rules';

export type ComboAssemblyInput = {
  readonly parentSerial: string;
  readonly componentSerials: readonly string[];
  readonly integratorOrgId: string;
  readonly requestId?: string;
  readonly consumerAccountId?: string;
};

async function validateComboRequest(
  tx: Prisma.TransactionClient,
  session: Session,
  input: ComboAssemblyInput,
  parentProductId: string,
) {
  if (!input.requestId) return null;
  const req = await tx.equipmentRequest.findUnique({
    where: { id: input.requestId },
    select: {
      id: true, destination: true, targetOrgId: true, requesterOrgId: true,
      productId: true, status: true, isCombo: true, comboCamerasCount: true, comboCameraProductId: true,
    },
  });
  if (!req) throw new Error('Solicitação de personalização não encontrada.');
  if (req.status !== 'PENDENTE') throw new Error('Apenas solicitações pendentes podem ser montadas.');
  const wrongTarget = req.destination !== 'GESTOR_DISTRIBUIDOR' || (session.role !== 'SUPORTE' && req.targetOrgId !== session.organizationId);
  if (wrongTarget) throw new Error('Solicitação não pertence à carteira deste distribuidor.');
  if (req.requesterOrgId !== input.integratorOrgId) {
    throw new Error('O integrador selecionado não é o solicitante desta personalização.');
  }
  if (!req.isCombo) throw new Error('A solicitação vinculada não é uma personalização.');
  if (req.productId !== parentProductId) {
    throw new Error('O equipamento principal selecionado não corresponde ao produto solicitado.');
  }
  if (req.comboCamerasCount && input.componentSerials.length !== req.comboCamerasCount) {
    throw new Error(`Selecione exatamente ${req.comboCamerasCount} câmera(s) para esta personalização.`);
  }
  return req;
}

export async function validateComboAssemblyContext(
  tx: Prisma.TransactionClient,
  session: Session,
  input: ComboAssemblyInput,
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

  const assemblyCheck = validateComboAssembly({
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

  const pendingRequest = await validateComboRequest(tx, session, input, parent.productId);
  return { parent, pendingRequest };
}
