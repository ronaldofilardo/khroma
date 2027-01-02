import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { requiresAcceptance } from '@/modules/compliance/domain/acceptance-policy-rules';
import {
  getPendingVersions,
  getUnconfirmedVersionIds,
  type CurrentLegalVersion,
} from '@/modules/compliance/domain/acceptance-rules';
import { buildAcceptanceProofRecords } from '@/modules/compliance/server/acceptance-proof-builder';
import { resolveAcceptanceProofSecret } from '@/modules/compliance/server/acceptance-proof-secret';
import { buildCommercialSnapshotForVersions } from '@/modules/compliance/server/commercial-snapshot-builder';
import { findAcceptedVersionIds, listCurrentVersionIds, listCurrentVersions, resolveRequiredTypesForSession } from '@/modules/compliance/server/acceptance-queries';
import { resolveLegalAcceptanceNotification } from '@/modules/hierarchy/server/hierarchy-notification-hooks';

const acceptInputSchema = z.object({
  versionIds: z.array(z.string().uuid()).min(1),
  ipAddress: z.string().max(45).optional(),
  ipSource: z.string().max(32).optional(),
  userAgent: z.string().max(512).optional(),
});

/** Versões vigentes que o usuário ainda precisa aceitar, conforme seu perfil. */
export async function listPendingAcceptances(session: Session): Promise<CurrentLegalVersion[]> {
  if (!requiresAcceptance(session.role)) return [];
  assertAuthorized(session, 'compliance:accept');

  return executeTenantTransaction(session, 'compliance:accept', async (tx) => {
    const requiredTypes = await resolveRequiredTypesForSession(tx, session);
    const currentIds = await listCurrentVersionIds(tx, requiredTypes);
    if (currentIds.length === 0) return [];
    const accepted = await findAcceptedVersionIds(tx, session.userId, currentIds);
    if (!currentIds.some((id) => !accepted.has(id))) return [];
    const current = await listCurrentVersions(tx, requiredTypes);
    return getPendingVersions(current, accepted);
  });
}

/** Registra o aceite das versões pendentes do perfil, com snapshot comercial quando aplicável. */
export async function acceptLegalDocuments(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'compliance:accept');
  const parsed = acceptInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados de aceite inválidos.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'compliance:accept', async (tx) => {
    if (typeof tx.$executeRaw === 'function') {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('legal-accept:' || ${session.userId}))`;
    }
    const requiredTypes = await resolveRequiredTypesForSession(tx, session);
    const current = await listCurrentVersions(tx, requiredTypes);
    const accepted = await findAcceptedVersionIds(
      tx,
      session.userId,
      current.map((version) => version.id),
    );
    const pending = getPendingVersions(current, accepted);
    if (getUnconfirmedVersionIds(pending, input.versionIds).length > 0) {
      throw new ValidationError('Os termos foram atualizados. Releia o conteúdo antes de aceitar.');
    }
    if (pending.length === 0) return { accepted: 0 };

    const snapshot = await buildCommercialSnapshotForVersions(
      tx,
      session.organizationId,
      pending.map((version) => version.type),
    );
    await tx.acceptance.createMany({
      data: buildAcceptanceProofRecords({
        versions: pending,
        userId: session.userId,
        subjectEmail: session.email,
        sessionId: session.sessionId,
        ipAddress: input.ipAddress ?? null,
        ipSource: input.ipSource ?? null,
        userAgent: input.userAgent ?? null,
        acceptedAt: new Date(),
        secret: resolveAcceptanceProofSecret(),
        snapshot,
      }),
    });
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'ACCEPT_LEGAL_DOCUMENTS',
      entityType: 'LegalDocumentVersion',
      entityId: session.userId,
      after: {
        versionIds: pending.map((version) => version.id),
        ipSource: input.ipSource ?? null,
        proofCount: pending.length,
        hasCommercialSnapshot: snapshot !== null,
      },
    });
    await resolveLegalAcceptanceNotification(tx, { organizationId: session.organizationId, userId: session.userId });
    return { accepted: pending.length };
  });
}
