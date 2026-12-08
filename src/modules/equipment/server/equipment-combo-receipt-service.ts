import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { validateComboReceiptVerification } from '../domain/combo-rules';
import { recordEquipmentMovements } from './equipment-movement-ledger';

export async function verifyAndAcceptCombo(
  session: Session,
  input: { readonly parentSerial: string; readonly scannedComponentSerials: readonly string[] },
) {
  assertAuthorized(session, 'equipment:receive');

  return executeTenantTransaction(session, 'equipment:receive', async (tx) => {
    const parent = await tx.equipmentInventory.findUnique({
      where: { serialNumber: input.parentSerial.trim() },
      include: {
        bundleComponents: { select: { id: true, serialNumber: true, status: true, assignedOrgId: true } },
      },
    });

    if (!parent) throw new Error(`Equipamento S/N ${input.parentSerial} não encontrado.`);
    if (session.role !== 'SUPORTE' && parent.assignedOrgId !== session.organizationId) {
      throw new Error('Esta personalização não pertence à sua organização.');
    }
    if (parent.status !== 'EM_TRANSITO_INTEGRADOR') {
      throw new Error('Esta personalização não está em trânsito para o seu integrador.');
    }

    const invalidComp = parent.bundleComponents.some(
      (comp) => comp.status !== 'EM_TRANSITO_INTEGRADOR' || comp.assignedOrgId !== parent.assignedOrgId,
    );
    if (invalidComp) {
      throw new Error('Um ou mais componentes da personalização não estão em trânsito para a mesma organização.');
    }

    const expectedSerials = parent.bundleComponents.map((component) => component.serialNumber);
    const verification = validateComboReceiptVerification(expectedSerials, input.scannedComponentSerials);

    if (!verification.verified) {
      const missingMsg = verification.missingSerials.length > 0 ? ` Faltam: ${verification.missingSerials.join(', ')}.` : '';
      const unexpectedMsg = verification.unexpectedSerials.length > 0 ? ` Não esperados: ${verification.unexpectedSerials.join(', ')}.` : '';
      throw new Error(`Divergência na conferência de seriais da personalização.${missingMsg}${unexpectedMsg}`);
    }

    const allIds = [parent.id, ...parent.bundleComponents.map((component) => component.id)];

    const updated = await tx.equipmentInventory.updateMany({
      where: { id: { in: allIds }, status: 'EM_TRANSITO_INTEGRADOR' },
      data: {
        status: 'CONSIGNADO_INTEGRADOR',
        updatedBy: session.userId,
      },
    });
    if (updated.count !== allIds.length) {
      throw new Error('Conflito de concorrência ao aceitar personalização.');
    }

    await recordEquipmentMovements(
      tx,
      allIds.map((inventoryId) => ({
        inventoryId,
        fromStatus: 'EM_TRANSITO_INTEGRADOR',
        toStatus: 'CONSIGNADO_INTEGRADOR',
        toOrgId: parent.assignedOrgId ?? session.organizationId,
        actorId: session.userId,
        reason: 'Conferência e aceite de personalização pelo Integrador',
      })),
    );

    return {
      parentSerial: parent.serialNumber,
      verifiedCount: parent.bundleComponents.length + 1,
    };
  });
}
