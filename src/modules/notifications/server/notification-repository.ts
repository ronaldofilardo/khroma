import type { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import type {
  NotificationCategory, NotificationCountsDto, NotificationKind,
  NotificationSummaryDto, NotificationType,
} from '../domain/notification-types';

const RETENTION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function getRetentionCutoff(now: Date): Date {
  return new Date(now.getTime() - RETENTION_DAYS * MS_PER_DAY);
}

/** Conta pendências abertas e avisos não lidos do usuário em paralelo. */
export async function countUnreadNotificationsInTx(
  tx: TenantTransaction,
  userId: string,
): Promise<NotificationCountsDto> {
  const [pendingCount, unreadAvisoCount] = await Promise.all([
    tx.notificationRecipient.count({
      where: { userId, notification: { kind: 'PENDENCIA', resolvedAt: null } },
    }),
    tx.notificationRecipient.count({
      where: { userId, readAt: null, notification: { kind: 'AVISO' } },
    }),
  ]);
  return { pendingCount, unreadAvisoCount, totalCount: pendingCount + unreadAvisoCount };
}

type ListNotificationsParams = {
  readonly userId: string;
  readonly kind: NotificationKind;
  readonly category?: NotificationCategory;
  readonly cursor?: string;
  readonly limit: number;
  readonly now?: Date;
};

export type ListNotificationsPageResult = {
  readonly entries: NotificationSummaryDto[];
  readonly nextCursor: string | null;
};

/** Lista notificações paginadas por cursor com select explícito (R-50). */
export async function listNotificationsPageInTx(
  tx: TenantTransaction,
  params: ListNotificationsParams,
): Promise<ListNotificationsPageResult> {
  const cutoff = getRetentionCutoff(params.now ?? new Date());
  const notificationFilter: Prisma.NotificationWhereInput = {
    kind: params.kind,
    ...(params.category ? { category: params.category } : {}),
    ...(params.kind === 'PENDENCIA' ? { resolvedAt: null } : {}),
  };
  const where: Prisma.NotificationRecipientWhereInput = {
    userId: params.userId,
    notification: notificationFilter,
    ...(params.kind === 'AVISO' ? { OR: [{ readAt: null }, { readAt: { gte: cutoff } }] } : {}),
  };
  const rows = await tx.notificationRecipient.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: params.limit + 1,
    ...(params.cursor ? { cursor: { id: params.cursor }, skip: 1 } : {}),
    select: {
      id: true, readAt: true, createdAt: true,
      notification: {
        select: {
          id: true, kind: true, category: true, type: true, title: true,
          body: true, href: true, groupCount: true, resolvedAt: true,
        },
      },
    },
  });
  const hasMore = rows.length > params.limit;
  const slice = hasMore ? rows.slice(0, params.limit) : rows;
  const lastRow = slice[slice.length - 1];
  return {
    entries: slice.map((row) => ({
      recipientId: row.id,
      notificationId: row.notification.id,
      kind: row.notification.kind,
      category: row.notification.category,
      type: row.notification.type,
      title: row.notification.title,
      body: row.notification.body,
      href: row.notification.href,
      groupCount: row.notification.groupCount,
      readAt: row.readAt ? row.readAt.toISOString() : null,
      resolvedAt: row.notification.resolvedAt ? row.notification.resolvedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    })),
    nextCursor: hasMore && lastRow ? lastRow.id : null,
  };
}

/** Marca uma notificação do próprio usuário como lida (anti-IDOR R-39). */
export async function markNotificationReadInTx(
  tx: TenantTransaction,
  params: { readonly userId: string; readonly recipientId: string },
): Promise<number> {
  const result = await tx.notificationRecipient.updateMany({
    where: { id: params.recipientId, userId: params.userId, readAt: null },
    data: { readAt: new Date() },
  });
  return result.count;
}

/** Marca todos os avisos não lidos do usuário como lidos. Pendências permanecem abertas. */
export async function markAllAvisosReadInTx(tx: TenantTransaction, userId: string): Promise<number> {
  const result = await tx.notificationRecipient.updateMany({
    where: { userId, readAt: null, notification: { kind: 'AVISO' } },
    data: { readAt: new Date() },
  });
  return result.count;
}

export async function listUserPreferencesInTx(
  tx: TenantTransaction,
  userId: string,
): Promise<Map<NotificationType, boolean>> {
  const rows = await tx.notificationPreference.findMany({
    where: { userId },
    select: { notificationType: true, muted: true },
  });
  return new Map(rows.map((row) => [row.notificationType as NotificationType, row.muted]));
}

export async function upsertUserPreferenceInTx(
  tx: TenantTransaction,
  params: {
    readonly userId: string;
    readonly organizationId: string;
    readonly notificationType: NotificationType;
    readonly muted: boolean;
  },
): Promise<void> {
  await tx.notificationPreference.upsert({
    where: { userId_notificationType: { userId: params.userId, notificationType: params.notificationType } },
    create: { userId: params.userId, organizationId: params.organizationId, notificationType: params.notificationType, muted: params.muted },
    update: { muted: params.muted },
  });
}
