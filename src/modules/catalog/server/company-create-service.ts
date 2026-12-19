import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { encryptField, hashDocument } from '@/lib/encrypt';
import type { Session } from '@/server/session';
import { createCompanyInputSchema } from '@/modules/catalog/company-schemas';
import { linkCompanyProducts } from './company-link-service';

const DUPLICATE_COMPANY_DOCUMENT_MESSAGE = 'CNPJ já cadastrado para outra empresa responsável.';

/**
 * Empresas responsáveis (Fornecedor) — criação (Sprint B, §6.1).
 * Documento protegido: criptografia em repouso e hash anti-duplicidade.
 */
export async function createCompany(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:company:manage');

  const parsed = createCompanyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para empresa responsável.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:company:manage', async (tx) => {
    const documentEncrypted = encryptField(input.document);
    const documentHash = hashDocument(input.document);

    const existing = await tx.responsibleCompany.findUnique({
      where: { documentHash },
      select: { id: true },
    });
    if (existing !== null) {
      throw new ConflictError(DUPLICATE_COMPANY_DOCUMENT_MESSAGE);
    }

    let company;
    try {
      company = await tx.responsibleCompany.create({
        data: { name: input.name, documentEncrypted, documentHash },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictError(DUPLICATE_COMPANY_DOCUMENT_MESSAGE);
      }
      throw error;
    }

    await linkCompanyProducts(tx, session, company.id, input);

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_COMPANY',
      entityType: 'ResponsibleCompany',
      entityId: company.id,
      after: { name: company.name, active: company.active },
    });

    return company;
  });
}
