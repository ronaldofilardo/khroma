import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { validateComboAssembly } from '../domain/combo-rules';

type AssembleComboServiceInput = {
  readonly parentSerial: string;
  readonly componentSerials: readonly string[];
  readonly integratorOrgId: string;
  readonly requestId?: string;
  readonly consumerAccountId?: string;
};

export async function assembleAndDispatchCombo(
  session: Session,
  input: AssembleComboServiceInput,
) {
  assertAuthorized(session, 'distribution:read');

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const parent = await tx.equipmentInventory.findUnique({
      where: { serialNumber: input.parentSerial.trim() },
      select: { id: true, serialNumber: true, status: true, distributorOrgId: true, parentInventoryId: true },
    });
    if (!parent) throw new Error(`Equipamento principal S/N ${input.parentSerial} não encontrado.`);
    if (parent.parentInventoryId) throw new Error('O equipamento selecionado já é componente de outro equipamento.');

    const assemblyCheck = validateComboAssembly({
      parentSerial: parent.serialNumber,
      componentSerials: input.componentSerials,
      parentStatus: parent.status,
      parentDistributorId: parent.distributorOrgId,
    });
    if (!assemblyCheck.valid) throw new Error(assemblyCheck.error);

    const components = await tx.equipmentInventory.findMany({
      where: {
        serialNumber: { in: [...input.componentSerials.map((serial) => serial.trim())] },
        distributorOrgId: parent.distributorOrgId,
        status: 'ESTOQUE_GESTOR',
        parentInventoryId: null,
      },
      select: { id: true, serialNumber: true },
    });

    if (components.length !== input.componentSerials.length) {
      throw new Error('Um ou mais componentes não foram encontrados no estoque do distribuidor ou já estão acoplados.');
    }

    const componentIds = components.map((component) => component.id);
    const consumerUpdate = input.consumerAccountId ? { currentConsumerAccountId: input.consumerAccountId } : {};

    await tx.equipmentInventory.updateMany({
      where: { id: { in: componentIds } },
      data: {
        parentInventoryId: parent.id,
        assignedOrgId: input.integratorOrgId,
        status: 'EM_TRANSITO_INTEGRADOR',
        ...consumerUpdate,
        updatedBy: session.userId,
      },
    });

    await tx.equipmentInventory.update({
      where: { id: parent.id },
      data: {
        assignedOrgId: input.integratorOrgId,
        status: 'EM_TRANSITO_INTEGRADOR',
        ...consumerUpdate,
        updatedBy: session.userId,
      },
    });

    if (input.requestId) {
      await tx.equipmentRequest.update({
        where: { id: input.requestId },
        data: {
          status: 'ATENDIDO',
          responseNotes: `Personalização montada (Equipamento S/N ${parent.serialNumber} + ${components.length} câmeras) e despachada.`,
          resolvedAt: new Date(),
          updatedBy: session.userId,
        },
      });
    }

    return {
      parentSerial: parent.serialNumber,
      componentCount: components.length,
      integratorOrgId: input.integratorOrgId,
    };
  });
}
