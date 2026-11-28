import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { encryptField, hashDocument } from '@/lib/encrypt';
import {
  createGuardianLinkInputSchema,
  createLegalDocumentVersionInputSchema,
} from '@/modules/compliance/types';

/**
 * Lista todos os documentos jurídicos e suas respectivas versões.
 */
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

/**
 * Publica uma nova versão de um documento jurídico (exclusivo SUPORTE).
 */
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

    // Se estiver marcando como VIGENTE, marca versões anteriores como SUBSTITUIDA
    if (input.status === 'VIGENTE') {
      await tx.legalDocumentVersion.updateMany({
        where: { documentId: document.id, status: 'VIGENTE' },
        data: { status: 'SUBSTITUIDA' },
      });
    }

    const version = await tx.legalDocumentVersion.create({
      data: {
        documentId: document.id,
        version: input.version,
        content: input.content,
        status: input.status,
        publishedBy: session.userId,
        publishedAt: input.status === 'VIGENTE' ? new Date() : null,
      },
    });

    return version;
  });
}


/**
 * Lista vínculos de menores e responsáveis (restrito ao SUPORTE).
 */
export async function listGuardianLinks(session: Session) {
  assertAuthorized(session, 'compliance:manage');

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    return tx.guardianLink.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  });
}

/**
 * Cadastra vínculo de menor e responsável legal com criptografia em repouso dos documentos.
 */
export async function createGuardianLink(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'compliance:manage');
  const input = createGuardianLinkInputSchema.parse(rawInput);

  const minorEncrypted = input.minorDocument ? encryptField(input.minorDocument) : null;
  const minorHash = input.minorDocument ? hashDocument(input.minorDocument) : null;

  const guardianEncrypted = input.guardianDocument ? encryptField(input.guardianDocument) : null;
  const guardianHash = input.guardianDocument ? hashDocument(input.guardianDocument) : null;

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    return tx.guardianLink.create({
      data: {
        minorFullName: input.minorFullName,
        minorDocumentEncrypted: minorEncrypted,
        minorDocumentHash: minorHash,
        guardianFullName: input.guardianFullName,
        guardianDocumentEncrypted: guardianEncrypted,
        guardianDocumentHash: guardianHash,
        relation: input.relation,
        verifiedAt: input.verified ? new Date() : null,
        active: true,
      },
    });
  });
}
