import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import type { LegalVersionStatusValue } from '../domain/legal-version-transition-rules';

export interface LegalVersionSummaryDto {
  readonly id: string;
  readonly version: string;
  readonly status: LegalVersionStatusValue;
  readonly publishedAt: Date | null;
  readonly createdAt: Date;
}

export interface LegalDocumentVersionsDto {
  readonly id: string;
  readonly type: string;
  readonly title: string;
  readonly versions: readonly LegalVersionSummaryDto[];
}

/** Lista documentos jurídicos e versões (exclusivo SUPORTE — protege rascunhos). */
export async function listLegalDocumentVersions(
  session: Session,
): Promise<LegalDocumentVersionsDto[]> {
  assertAuthorized(session, 'compliance:manage');
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
  }

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const documents = await tx.legalDocument.findMany({
      orderBy: { type: 'asc' },
      select: {
        id: true,
        type: true,
        title: true,
        versions: {
          orderBy: { createdAt: 'desc' },
          select: { id: true, version: true, status: true, publishedAt: true, createdAt: true },
        },
      },
    });
    return documents.map((doc) => ({
      id: doc.id,
      type: doc.type,
      title: doc.title,
      versions: doc.versions.map((ver) => ({
        id: ver.id,
        version: ver.version,
        status: ver.status as LegalVersionStatusValue,
        publishedAt: ver.publishedAt,
        createdAt: ver.createdAt,
      })),
    }));
  });
}
