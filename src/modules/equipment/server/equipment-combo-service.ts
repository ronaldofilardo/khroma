import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import {
  validateComboAssembly,
  validateComboReceiptVerification,
} from '../domain/combo-rules';

export type AssembleComboServiceInput = {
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
    if (!parent) throw new Error(`Totem principal S/N ${input.parentSerial} não encontrado.`);
    if (parent.parentInventoryId) throw new Error('O equipamento selecionado já é componente de outro totem.');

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
          responseNotes: `Combo montado (Totem S/N ${parent.serialNumber} + ${components.length} câmeras) e despachado.`,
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

export async function verifyAndAcceptCombo(
  session: Session,
  input: { readonly parentSerial: string; readonly scannedComponentSerials: readonly string[] },
) {
  return executeTenantTransaction(session, 'conta:read', async (tx) => {
    const parent = await tx.equipmentInventory.findUnique({
      where: { serialNumber: input.parentSerial.trim() },
      include: {
        bundleComponents: { select: { id: true, serialNumber: true } },
      },
    });

    if (!parent) throw new Error(`Totem S/N ${input.parentSerial} não encontrado.`);
    if (parent.status !== 'EM_TRANSITO_INTEGRADOR') {
      throw new Error('Este combo não está em trânsito para o seu integrador.');
    }

    const expectedSerials = parent.bundleComponents.map((component) => component.serialNumber);
    const verification = validateComboReceiptVerification(expectedSerials, input.scannedComponentSerials);

    if (!verification.verified) {
      const missingMsg = verification.missingSerials.length > 0 ? ` Faltam: ${verification.missingSerials.join(', ')}.` : '';
      const unexpectedMsg = verification.unexpectedSerials.length > 0 ? ` Não esperados: ${verification.unexpectedSerials.join(', ')}.` : '';
      throw new Error(`Divergência na conferência de seriais do combo.${missingMsg}${unexpectedMsg}`);
    }

    const allIds = [parent.id, ...parent.bundleComponents.map((component) => component.id)];

    await tx.equipmentInventory.updateMany({
      where: { id: { in: allIds } },
      data: {
        status: 'CONSIGNADO_INTEGRADOR',
        updatedBy: session.userId,
      },
    });

    return {
      parentSerial: parent.serialNumber,
      verifiedCount: parent.bundleComponents.length + 1,
    };
  });
}
