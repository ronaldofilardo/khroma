import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { validateComboReceiptVerification } from '../domain/combo-rules';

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

    if (!parent) throw new Error(`Equipamento S/N ${input.parentSerial} não encontrado.`);
    if (parent.status !== 'EM_TRANSITO_INTEGRADOR') {
      throw new Error('Esta personalização não está em trânsito para o seu integrador.');
    }

    const expectedSerials = parent.bundleComponents.map((component) => component.serialNumber);
    const verification = validateComboReceiptVerification(expectedSerials, input.scannedComponentSerials);

    if (!verification.verified) {
      const missingMsg = verification.missingSerials.length > 0 ? ` Faltam: ${verification.missingSerials.join(', ')}.` : '';
      const unexpectedMsg = verification.unexpectedSerials.length > 0 ? ` Não esperados: ${verification.unexpectedSerials.join(', ')}.` : '';
      throw new Error(`Divergência na conferência de seriais da personalização.${missingMsg}${unexpectedMsg}`);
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
