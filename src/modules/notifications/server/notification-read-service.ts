import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { hasRolePermission } from '@/server/role-permissions';
import type { Permission } from '@/server/permissions';
import type { Session } from '@/server/session';
import { canMuteNotificationType, listMutableNotificationTypes } from '../domain/notification-catalog-rules';
import {
  NOTIFICATION_CATEGORIES, NOTIFICATION_KINDS, NOTIFICATION_TYPES,
  type NotificationCountsDto, type NotificationPreferenceDto, type NotificationRole,
} from '../domain/notification-types';
import {
  countUnreadNotificationsInTx, listNotificationsPageInTx, listUserPreferencesInTx,
  markAllAvisosReadInTx, markNotificationReadInTx, upsertUserPreferenceInTx,
  type ListNotificationsPageResult,
} from './notification-repository';

const listQuerySchema = z.object({
  kind: z.enum(NOTIFICATION_KINDS).default('PENDENCIA'),
  category: z.enum(NOTIFICATION_CATEGORIES).optional(),
  cursor: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).default(30),
});
const markReadSchema = z.object({ recipientId: z.string().uuid() });
const toggleMuteSchema = z.object({ type: z.enum(NOTIFICATION_TYPES), muted: z.boolean() });

export async function getNotificationCounts(session: Session): Promise<NotificationCountsDto> {
  return executeTenantTransaction(session, 'notification:read', (tx) => countUnreadNotificationsInTx(tx, session.userId));
}

export async function listMyNotifications(session: Session, rawQuery: unknown): Promise<ListNotificationsPageResult> {
  const parsed = listQuerySchema.safeParse(rawQuery);
  if (!parsed.success) throw new ValidationError('Filtros de notificação inválidos.', parsed.error.flatten().fieldErrors);
  return executeTenantTransaction(session, 'notification:read', (tx) =>
    listNotificationsPageInTx(tx, { userId: session.userId, ...parsed.data }),
  );
}

export async function markMyNotificationRead(session: Session, rawInput: unknown): Promise<number> {
  const parsed = markReadSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Identificador de notificação inválido.', parsed.error.flatten().fieldErrors);
  return executeTenantTransaction(session, 'notification:manage', (tx) =>
    markNotificationReadInTx(tx, { userId: session.userId, recipientId: parsed.data.recipientId }),
  );
}

export async function markAllMyAvisosRead(session: Session): Promise<number> {
  return executeTenantTransaction(session, 'notification:manage', (tx) => markAllAvisosReadInTx(tx, session.userId));
}

export async function listMyNotificationPreferences(session: Session): Promise<NotificationPreferenceDto[]> {
  return executeTenantTransaction(session, 'notification:read', async (tx) => {
    const mutedMap = await listUserPreferencesInTx(tx, session.userId);
    const available = listMutableNotificationTypes(
      session.role as NotificationRole,
      (candidateRole, permission) => hasRolePermission(candidateRole, permission as Permission),
    );
    return available.map(({ type, spec }) => ({
      type, category: spec.category, label: spec.label, muted: mutedMap.get(type) ?? false,
    }));
  });
}

export async function toggleMyNotificationPreference(session: Session, rawInput: unknown): Promise<void> {
  const parsed = toggleMuteSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Preferência de notificação inválida.', parsed.error.flatten().fieldErrors);
  if (!canMuteNotificationType(parsed.data.type)) throw new ValidationError('Pendências não podem ser silenciadas.');
  await executeTenantTransaction(session, 'notification:manage', (tx) =>
    upsertUserPreferenceInTx(tx, {
      userId: session.userId, organizationId: session.organizationId,
      notificationType: parsed.data.type, muted: parsed.data.muted,
    }),
  );
}
