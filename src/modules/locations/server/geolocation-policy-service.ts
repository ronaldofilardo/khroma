import { assertAuthorized } from '@/server/authorize';
import { recordAudit } from '@/server/audit';
import { ForbiddenError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import type { GeolocationPolicyValues } from '../domain/location-types';
import { updateGeolocationPolicySchema } from '../location-schemas';

export const DEFAULT_GEOLOCATION_POLICY: GeolocationPolicyValues = {
  maxRegisterAccuracyMeters: 30,
  defaultPointRadiusMeters: 50,
  maxPointRadiusMeters: 500,
  largeRadiusWarningMeters: 200,
  pendingLocationSlaHours: 48,
  offlineQueueMaxHours: 48,
};

export async function getGeolocationPolicy(
  tx: TenantTransaction,
): Promise<GeolocationPolicyValues> {
  if (!tx.geolocationPolicyConfig || typeof tx.geolocationPolicyConfig.findFirst !== 'function') {
    return DEFAULT_GEOLOCATION_POLICY;
  }
  const existing = await tx.geolocationPolicyConfig.findFirst({
    orderBy: { updatedAt: 'desc' },
  });
  if (!existing) return DEFAULT_GEOLOCATION_POLICY;
  return {
    maxRegisterAccuracyMeters: existing.maxRegisterAccuracyMeters,
    defaultPointRadiusMeters: existing.defaultPointRadiusMeters,
    maxPointRadiusMeters: existing.maxPointRadiusMeters,
    largeRadiusWarningMeters: existing.largeRadiusWarningMeters,
    pendingLocationSlaHours: existing.pendingLocationSlaHours,
    offlineQueueMaxHours: existing.offlineQueueMaxHours,
  };
}

export async function updateGeolocationPolicy(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:policy:manage');
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
  }

  const parsed = updateGeolocationPolicySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      'Dados inválidos para política de geolocalização.',
      parsed.error.flatten().fieldErrors,
    );
  }
  const payload = parsed.data;
  if (payload.defaultPointRadiusMeters > payload.maxPointRadiusMeters) {
    throw new ValidationError('Raio padrão não pode ultrapassar o raio máximo.');
  }

  return executeTenantTransaction(session, 'config:policy:manage', async (tx) => {
    const current = await tx.geolocationPolicyConfig.findFirst({ orderBy: { updatedAt: 'desc' } });
    const saved = current
      ? await tx.geolocationPolicyConfig.update({
          where: { id: current.id },
          data: { ...payload, updatedBy: session.userId },
        })
      : await tx.geolocationPolicyConfig.create({
          data: { ...payload, updatedBy: session.userId },
        });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_GEOLOCATION_POLICY',
      entityType: 'GeolocationPolicyConfig',
      entityId: saved.id,
      before: current ?? undefined,
      after: payload,
    });
    return saved;
  });
}
