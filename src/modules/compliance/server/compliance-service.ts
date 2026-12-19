import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { createLegalDocumentVersionInputSchema } from '@/modules/compliance/types';

/** Lista todos os documentos jurídicos e suas respectivas versões. */
export async function listLegalDocuments(session: Session) {
  assertAuthorized(session, 'compliance:read');

  return executeTenantTransaction(session, 'compliance:read', async (tx) => {
    return tx.legalDocument.findMany({
      include: {
        versions: {
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { title: 'asc' },
    });
  });
}

/** Publica uma nova versão de um documento jurídico (exclusivo SUPORTE). */
export async function createLegalDocumentVersion(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'compliance:manage');
  const input = createLegalDocumentVersionInputSchema.parse(rawInput);

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    let document = await tx.legalDocument.findUnique({
      where: { type: input.type },
    });

    if (!document) {
      document = await tx.legalDocument.create({
        data: {
          type: input.type,
          title: input.title,
        },
      });
    }

    if (input.status === 'VIGENTE') {
      await tx.legalDocumentVersion.updateMany({
        where: { documentId: document.id, status: 'VIGENTE' },
        data: { status: 'SUBSTITUIDA' },
      });
    }

    return tx.legalDocumentVersion.create({
      data: {
        documentId: document.id,
        version: input.version,
        content: input.content,
        status: input.status,
        publishedBy: session.userId,
        publishedAt: input.status === 'VIGENTE' ? new Date() : null,
      },
    });
  });
}
