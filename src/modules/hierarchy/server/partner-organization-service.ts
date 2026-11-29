import type { TenantTransaction } from '@/server/tenant-transaction';
import { ConflictError } from '@/server/errors';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import { Prisma } from '@prisma/client';

const DUPLICATE_DOCUMENT_MESSAGE = 'CNPJ já cadastrado para outra organização.';

/** Duplicidade de CNPJ vira ConflictError antes (e sob corrida, depois) da escrita. */
export async function assertDocumentIsUnique(
  tx: TenantTransaction,
  documentHash: string,
): Promise<void> {
  const existing = await tx.organization.findFirst({
    where: { documentHash },
    select: { id: true },
  });
  if (existing !== null) {
    throw new ConflictError(DUPLICATE_DOCUMENT_MESSAGE);
  }
}

/** Cria a organização parceira traduzindo violação única de CNPJ em ConflictError. */
export async function createPartnerOrganization(
  tx: TenantTransaction,
  data: Prisma.OrganizationUncheckedCreateInput,
) {
  try {
    return await tx.organization.create({ data });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError(DUPLICATE_DOCUMENT_MESSAGE);
    }
    throw error;
  }
}
