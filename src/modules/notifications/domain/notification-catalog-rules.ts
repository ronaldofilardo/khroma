import { NOTIFICATION_CATALOG_OPS } from './notification-catalog-ops';
import { NOTIFICATION_CATALOG_BILLING } from './notification-catalog-billing';
import { NOTIFICATION_CATALOG_COMMON } from './notification-catalog-common';
import type { NotificationRole, NotificationSpec, NotificationType } from './notification-types';

const NOTIFICATION_CATALOG: Record<NotificationType, NotificationSpec> = {
  ...NOTIFICATION_CATALOG_OPS,
  ...NOTIFICATION_CATALOG_BILLING,
  ...NOTIFICATION_CATALOG_COMMON,
};

export function getNotificationSpec(type: NotificationType): NotificationSpec {
  return NOTIFICATION_CATALOG[type];
}

export function canMuteNotificationType(type: NotificationType): boolean {
  const spec = NOTIFICATION_CATALOG[type];
  return spec.kind === 'AVISO' && spec.mutable;
}

export function listMutableNotificationTypes(
  role: NotificationRole,
  hasPermission: (candidateRole: NotificationRole, permission: string) => boolean,
): readonly { readonly type: NotificationType; readonly spec: NotificationSpec }[] {
  return (Object.entries(NOTIFICATION_CATALOG) as [NotificationType, NotificationSpec][])
    .filter(([, spec]) => {
      if (spec.kind !== 'AVISO' || !spec.mutable) return false;
      return spec.allowedRoles.includes(role) && hasPermission(role, spec.requiredPermission);
    })
    .map(([type, spec]) => ({ type, spec }));
}
