import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { encryptField, hashDocument, normalizeDocument } from '@/lib/encrypt';
import type { Session } from '@/server/session';
import {
  assertCanRevokeGuardianLink,
  assertCanVerifyGuardianLink,
} from '../domain/guardian-link-rules';

const createGuardianSchema = z.object({
  minorFullName: z.string().trim().min(2).max(160),
  minorDocument: z.string().trim().min(11).max(18),
  guardianFullName: z.string().trim().min(2).max(160),
  guardianDocument: z.string().trim().min(11).max(18),
  relation: z.enum(['PAI', 'MAE', 'TUTOR_LEGAL']),
});

const linkIdSchema = z.object({ linkId: z.string().uuid('Vínculo inválido.') });

function assertSupport(session: Session): void {
  assertAuthorized(session, 'compliance:manage');
  if (session.scope !== 'SUPORTE') throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
}

function parseLinkId(rawInput: unknown): string {
  const parsed = linkIdSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos.', parsed.error.flatten().fieldErrors);
  return parsed.data.linkId;
}

export async function createGuardianLink(session: Session, rawInput: unknown) {
  assertSupport(session);
  const parsed = createGuardianSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Dados inválidos.', parsed.error.flatten().fieldErrors);

  const minorNorm = normalizeDocument(parsed.data.minorDocument);
  const guardianNorm = normalizeDocument(parsed.data.guardianDocument);

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const created = await tx.guardianLink.create({
      data: {
        minorFullName: parsed.data.minorFullName, minorDocumentEncrypted: encryptField(minorNorm),
        minorDocumentHash: hashDocument(minorNorm), guardianFullName: parsed.data.guardianFullName,
        guardianDocumentEncrypted: encryptField(guardianNorm), guardianDocumentHash: hashDocument(guardianNorm),
        relation: parsed.data.relation, active: true, verifiedAt: null,
        createdBy: session.userId, updatedBy: session.userId,
      },
      select: { id: true, relation: true, active: true, verifiedAt: true },
    });
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_GUARDIAN_LINK', entityType: 'GuardianLink', entityId: created.id,
      after: { linkId: created.id, relation: created.relation, stage: 'PENDENTE_VERIFICACAO' },
    });
    return created;
  });
}

export async function verifyGuardianLink(session: Session, rawInput: unknown) {
  assertSupport(session);
  const linkId = parseLinkId(rawInput);

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const current = await tx.guardianLink.findUnique({
      where: { id: linkId }, select: { id: true, active: true, verifiedAt: true },
    });
    if (!current) throw new NotFoundError('Vínculo de responsável não encontrado.');
    assertCanVerifyGuardianLink(current);

    const now = new Date();
    const updated = await tx.guardianLink.updateMany({
      where: { id: current.id, active: true, verifiedAt: null },
      data: { verifiedAt: now, updatedBy: session.userId },
    });
    if (updated.count !== 1) throw new ConflictError('Vínculo já foi alterado concorrentemente.');
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'VERIFY_GUARDIAN_LINK', entityType: 'GuardianLink', entityId: current.id,
      before: { stage: 'PENDENTE_VERIFICACAO' }, after: { stage: 'ATIVO_VERIFICADO' },
    });
    return { id: current.id, verifiedAt: now };
  });
}

export async function revokeGuardianLink(session: Session, rawInput: unknown) {
  assertSupport(session);
  const linkId = parseLinkId(rawInput);

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const current = await tx.guardianLink.findUnique({
      where: { id: linkId }, select: { id: true, active: true, verifiedAt: true },
    });
    if (!current) throw new NotFoundError('Vínculo de responsável não encontrado.');
    assertCanRevokeGuardianLink(current);

    const updated = await tx.guardianLink.updateMany({
      where: { id: current.id, active: true },
      data: { active: false, updatedBy: session.userId },
    });
    if (updated.count !== 1) throw new ConflictError('Vínculo já foi revogado concorrentemente.');
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'REVOKE_GUARDIAN_LINK', entityType: 'GuardianLink', entityId: current.id,
      before: { active: true }, after: { active: false, stage: 'REVOGADO' },
    });
    return { id: current.id, active: false };
  });
}
