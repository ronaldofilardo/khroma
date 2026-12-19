import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { validateDistributionLineInvoiceSchema } from '@/modules/distribution/types';
import { requiresInvoice } from '@/modules/distribution/domain/distribution-line-invoice-rules';
import type { DistributionActor } from '@/modules/distribution/domain/distribution-types';
import { assertSupportScope } from './distribution-scope-guard';

/** Registra e valida a NF apresentada por empresa (Fornecedor) ou Gestor em uma linha de repasse. */
export async function validateDistributionLineInvoice(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'distribution:manage');
  assertSupportScope(session);

  const parsed = validateDistributionLineInvoiceSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Nota Fiscal.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'distribution:manage', async (tx) => {
    const line = await tx.distributionLine.findUnique({
      where: { id: parsed.data.lineId },
      select: { id: true, runId: true, actor: true, invoiceNumber: true, invoiceStatus: true },
    });
    if (line === null) throw new NotFoundError('Linha de distribuição não encontrada.');
    if (!requiresInvoice(line.actor as DistributionActor)) {
      throw new ConflictError('A linha da Khroma (SUPORTE) é dispensada de Nota Fiscal.');
    }

    const now = new Date();
    const updated = await tx.distributionLine.update({
      where: { id: line.id },
      data: {
        invoiceNumber: parsed.data.invoiceNumber,
        invoiceStatus: 'NF_VALIDADA',
        invoiceValidatedAt: now,
        updatedBy: session.userId,
      },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'VALIDATE_DISTRIBUTION_LINE_INVOICE',
      entityType: 'DistributionLine',
      entityId: line.id,
      before: { invoiceNumber: line.invoiceNumber, invoiceStatus: line.invoiceStatus },
      after: { invoiceNumber: updated.invoiceNumber, invoiceStatus: updated.invoiceStatus },
    });

    return updated;
  });
}
