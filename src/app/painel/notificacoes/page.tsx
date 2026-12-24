import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { assertAuthorized } from '@/server/authorize';
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_KINDS,
  type NotificationCategory,
  type NotificationKind,
} from '@/modules/notifications/domain/notification-types';
import {
  getNotificationCounts,
  listMyNotificationPreferences,
  listMyNotifications,
} from '@/modules/notifications/server/notification-read-service';
import { NotificationCenterView } from './components/NotificationCenterView';

type NotificationsPageProps = {
  readonly searchParams: Promise<{
    readonly tab?: string;
    readonly category?: string;
    readonly cursor?: string;
  }>;
};

function parseKind(rawTab: string | undefined): NotificationKind {
  return NOTIFICATION_KINDS.includes(rawTab as NotificationKind)
    ? (rawTab as NotificationKind)
    : 'PENDENCIA';
}

function parseCategory(rawCategory: string | undefined): NotificationCategory | undefined {
  return NOTIFICATION_CATEGORIES.includes(rawCategory as NotificationCategory)
    ? (rawCategory as NotificationCategory)
    : undefined;
}

export default async function NotificacoesPage({ searchParams }: NotificationsPageProps) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  try {
    assertAuthorized(session, 'notification:read');
  } catch {
    redirect('/painel');
  }

  const resolvedParams = await searchParams;
  const activeKind = parseKind(resolvedParams.tab);
  const activeCategory = parseCategory(resolvedParams.category);
  const cursor = resolvedParams.cursor;

  const [counts, page, preferences] = await Promise.all([
    getNotificationCounts(session),
    listMyNotifications(session, { kind: activeKind, category: activeCategory, cursor, limit: 30 }),
    listMyNotificationPreferences(session),
  ]);

  return (
    <NotificationCenterView
      activeKind={activeKind}
      activeCategory={activeCategory}
      counts={counts}
      entries={page.entries}
      nextCursor={page.nextCursor}
      preferences={preferences}
    />
  );
}
