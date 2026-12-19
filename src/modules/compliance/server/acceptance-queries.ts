import type { LegalDocumentType } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { getRequiredDocumentTypesForUser } from '@/modules/compliance/domain/acceptance-policy-rules';
import type { CurrentLegalVersion } from '@/modules/compliance/domain/acceptance-rules';

/** Descobre se a organização do integrador possui gestor vinculado. */
export async function resolveOrganizationHasManager(
  tx: TenantTransaction,
  organizationId: string,
): Promise<boolean> {
  const organization = await tx.organization.findUnique({
    where: { id: organizationId },
    select: { managerId: true },
  });
  return organization?.managerId !== null && organization?.managerId !== undefined;
}

/** Resolve a lista de tipos obrigatórios para a sessão corrente. */
export async function resolveRequiredTypesForSession(
  tx: TenantTransaction,
  session: Pick<Session, 'role' | 'organizationId'>,
): Promise<readonly LegalDocumentType[]> {
  const hasManager =
    session.role === 'INTEGRADOR'
      ? await resolveOrganizationHasManager(tx, session.organizationId)
      : false;
  return getRequiredDocumentTypesForUser(session.role, hasManager);
}

/** Versões VIGENTE filtradas pelos tipos informados. */
export async function listCurrentVersions(
  tx: TenantTransaction,
  types: readonly LegalDocumentType[],
): Promise<CurrentLegalVersion[]> {
  if (types.length === 0) return [];
  const rows = await tx.legalDocumentVersion.findMany({
    where: { status: 'VIGENTE', document: { type: { in: [...types] } } },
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

/** Apenas os IDs das versões VIGENTE obrigatórias, evitando trafegar `content`. */
export async function listCurrentVersionIds(
  tx: TenantTransaction,
  types: readonly LegalDocumentType[],
): Promise<string[]> {
  if (types.length === 0) return [];
  const rows = await tx.legalDocumentVersion.findMany({
    where: { status: 'VIGENTE', document: { type: { in: [...types] } } },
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
  if (versionIds.length === 0) return new Set<string>();
  const rows = await tx.acceptance.findMany({
    where: { userId, versionId: { in: versionIds } },
    select: { versionId: true },
  });
  return new Set(rows.map((row) => row.versionId));
}
