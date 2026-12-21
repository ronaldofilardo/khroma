import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isUniqueConstraintError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';
import {
  assertCanTransitionLegalVersion,
  type LegalVersionStatusValue,
} from '../domain/legal-version-transition-rules';

const createDraftSchema = z.object({
  documentId: z.string().uuid('Documento jurídico inválido.'),
  version: z.string().trim().min(1, 'Informe a versão.').max(20),
  content: z.string().trim().min(10, 'Conteúdo muito curto.').max(200_000),
});

const versionIdSchema = z.object({
  versionId: z.string().uuid('Versão jurídica inválida.'),
});

function assertSupport(session: Session): void {
  assertAuthorized(session, 'compliance:manage');
  if (session.scope !== 'SUPORTE') throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
}

function parseVersionId(rawInput: unknown): string {
  const parsed = versionIdSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos.', parsed.error.flatten().fieldErrors);
  return parsed.data.versionId;
}

export async function createLegalVersionDraft(session: Session, rawInput: unknown) {
  assertSupport(session);
  const parsed = createDraftSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos.', parsed.error.flatten().fieldErrors);

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    let created;
    try {
      created = await tx.legalDocumentVersion.create({
        data: {
          documentId: parsed.data.documentId, version: parsed.data.version,
          content: parsed.data.content, status: 'RASCUNHO',
          createdBy: session.userId, updatedBy: session.userId,
        },
        select: { id: true, documentId: true, version: true, status: true },
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) throw new ConflictError('Esta versão já existe para o documento.');
      throw error;
    }
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_LEGAL_VERSION_DRAFT', entityType: 'LegalDocumentVersion', entityId: created.id,
      after: { documentId: created.documentId, version: created.version, status: created.status },
    });
    return created;
  });
}

async function transitionLegalVersion(
  session: Session,
  rawInput: unknown,
  target: 'PENDENTE_VALIDACAO_JURIDICA' | 'RASCUNHO' | 'VIGENTE',
) {
  assertSupport(session);
  const versionId = parseVersionId(rawInput);

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const current = await tx.legalDocumentVersion.findUnique({
      where: { id: versionId },
      select: { id: true, documentId: true, version: true, status: true },
    });
    if (!current) throw new NotFoundError('Versão jurídica não encontrada.');
    assertCanTransitionLegalVersion(current.status as LegalVersionStatusValue, target);

    const now = new Date();
    if (target === 'VIGENTE') {
      await tx.legalDocumentVersion.updateMany({
        where: { documentId: current.documentId, status: 'VIGENTE' },
        data: { status: 'SUBSTITUIDA', updatedBy: session.userId },
      });
    }
    const updated = await tx.legalDocumentVersion.updateMany({
      where: { id: current.id, status: current.status },
      data: {
        status: target,
        updatedBy: session.userId,
        ...(target === 'VIGENTE' ? { publishedBy: session.userId, publishedAt: now } : {}),
      },
    });
    if (updated.count !== 1) throw new ConflictError('Versão jurídica já foi alterada concorrentemente.');
    await recordAudit(tx, session.userId, session.organizationId, {
      action: target === 'VIGENTE' ? 'PUBLISH_LEGAL_VERSION' : 'TRANSITION_LEGAL_VERSION',
      entityType: 'LegalDocumentVersion', entityId: current.id,
      before: { status: current.status }, after: { status: target, version: current.version },
    });
    return { id: current.id, status: target };
  });
}

export const submitLegalVersionForReview = (session: Session, rawInput: unknown) =>
  transitionLegalVersion(session, rawInput, 'PENDENTE_VALIDACAO_JURIDICA');
export const returnLegalVersionToDraft = (session: Session, rawInput: unknown) =>
  transitionLegalVersion(session, rawInput, 'RASCUNHO');
export const publishLegalVersion = (session: Session, rawInput: unknown) =>
  transitionLegalVersion(session, rawInput, 'VIGENTE');
