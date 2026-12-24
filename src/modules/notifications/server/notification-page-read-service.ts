import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { hasRolePermission } from '@/server/role-permissions';
import type { Permission } from '@/server/permissions';
import type { Session } from '@/server/session';
import { listMutableNotificationTypes } from '../domain/notification-catalog-rules';
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_KINDS,
  type NotificationCountsDto,
  type NotificationPreferenceDto,
  type NotificationRole,
} from '../domain/notification-types';
import {
  countUnreadNotificationsInTx,
  listNotificationsPageInTx,
  listUserPreferencesInTx,
  type ListNotificationsPageResult,
} from './notification-repository';

const pageQuerySchema = z.object({
  kind: z.enum(NOTIFICATION_KINDS).default('PENDENCIA'),
  category: z.enum(NOTIFICATION_CATEGORIES).optional(),
  cursor: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).default(30),
});

export type NotificationsPageData = {
  readonly counts: NotificationCountsDto;
  readonly page: ListNotificationsPageResult;
  readonly preferences: NotificationPreferenceDto[];
};

/**
 * Carrega contadores, página atual e preferências de notificação em 1 única
 * transação tenant (elimina 2 round-trips BEGIN/set_config/COMMIT no pooler).
 */
export async function loadNotificationsPageData(
  session: Session,
  rawQuery: unknown,
): Promise<NotificationsPageData> {
  const parsed = pageQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    throw new ValidationError('Filtros de notificação inválidos.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'notification:read', async (tx) => {
    const [counts, page, mutedMap] = await Promise.all([
      countUnreadNotificationsInTx(tx, session.userId),
      listNotificationsPageInTx(tx, { userId: session.userId, ...parsed.data }),
      listUserPreferencesInTx(tx, session.userId),
    ]);

    const available = listMutableNotificationTypes(
      session.role as NotificationRole,
      (candidateRole, permission) => hasRolePermission(candidateRole, permission as Permission),
    );
    const preferences: NotificationPreferenceDto[] = available.map(({ type, spec }) => ({
      type,
      category: spec.category,
      label: spec.label,
      muted: mutedMap.get(type) ?? false,
    }));

    return { counts, page, preferences };
  });
}
