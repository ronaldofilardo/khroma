import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  REQUIRED_ACCEPTANCE_TYPES,
  type CurrentLegalVersion,
} from '@/modules/compliance/domain/acceptance-rules';

/** Versões VIGENTE de termos e política. Usada pela tela de aceite e pelo bloqueio no servidor. */
export async function listCurrentVersions(tx: TenantTransaction): Promise<CurrentLegalVersion[]> {
  const rows = await tx.legalDocumentVersion.findMany({
    where: { status: 'VIGENTE', document: { type: { in: [...REQUIRED_ACCEPTANCE_TYPES] } } },
    select: {
      id: true,
      version: true,
      content: true,
      document: { select: { type: true, title: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    version: row.version,
    content: row.content,
    type: row.document.type,
    title: row.document.title,
  }));
}

/** Apenas os IDs das versões VIGENTE obrigatórias, evitando trafegar `content` na checagem. */
export async function listCurrentVersionIds(tx: TenantTransaction): Promise<string[]> {
  const rows = await tx.legalDocumentVersion.findMany({
    where: { status: 'VIGENTE', document: { type: { in: [...REQUIRED_ACCEPTANCE_TYPES] } } },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

/** Ids das versões que o usuário já aceitou, entre as informadas. */
export async function findAcceptedVersionIds(
  tx: TenantTransaction,
  userId: string,
  versionIds: string[],
): Promise<Set<string>> {
  const rows = await tx.acceptance.findMany({
    where: { userId, versionId: { in: versionIds } },
    select: { versionId: true },
  });
  return new Set(rows.map((row) => row.versionId));
}
