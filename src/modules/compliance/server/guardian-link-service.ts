import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { encryptField, hashDocument } from '@/lib/encrypt';
import { createGuardianLinkInputSchema } from '@/modules/compliance/types';

/** Lista vínculos de menores e responsáveis (restrito ao SUPORTE). */
export async function listGuardianLinks(session: Session) {
  assertAuthorized(session, 'compliance:manage');

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    return tx.guardianLink.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  });
}

/** Cadastra vínculo de menor e responsável legal com criptografia em repouso dos documentos. */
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
