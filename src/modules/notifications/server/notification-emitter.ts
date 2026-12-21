import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Permission } from '@/server/permissions';
import { hasRolePermission } from '@/server/role-permissions';
import { getNotificationSpec } from '../domain/notification-catalog-rules';
import { sanitizeNotificationHref } from '../domain/notification-href-rules';
import { resolveEligibleRoles } from '../domain/notification-recipient-rules';
import type { NotificationRole, NotificationType } from '../domain/notification-types';

export type EmitNotificationInput = {
  readonly targetOrganizationId: string | null;
  readonly type: NotificationType;
  readonly title: string;
  readonly body: string;
  readonly href: string;
  readonly entityType: string;
  readonly entityId?: string | null;
  readonly dedupeKey: string;
  readonly groupCount?: number;
  readonly actorId?: string | null;
  readonly candidateRoles?: readonly NotificationRole[];
};

export type ResolveNotificationInput = {
  readonly targetOrganizationId: string | null;
  readonly dedupeKey: string;
  readonly resolvedBy: string | null;
};

/**
 * Emite ou agrupa uma notificação dentro da mesma transação de negócio.
 * Usa função SQL compatível com FORCE RLS sem expor usuários cross-tenant.
 */
export async function emitNotificationInTx(
  tx: TenantTransaction,
  input: EmitNotificationInput,
): Promise<string | null> {
  if (typeof tx.$queryRaw !== 'function') return null;
  const spec = getNotificationSpec(input.type);
  const allowedRoles = resolveEligibleRoles(
    input.type,
    (role, permission) => hasRolePermission(role, permission as Permission),
    input.candidateRoles,
  );
  if (allowedRoles.length === 0) return null;

  const safeHref = sanitizeNotificationHref(input.href);
  const safeGroupCount = Math.max(1, Math.trunc(input.groupCount ?? 1));

  const rows = await tx.$queryRaw<Array<{ id: string | null }>>`
    SELECT public.emit_notification_in_tx(
      ${input.targetOrganizationId}::uuid,
      ${spec.kind}::notification_kind,
      ${spec.category}::notification_category,
      ${input.type}::notification_type,
      ${input.title.slice(0, 160)},
      ${input.body.slice(0, 300)},
      ${safeHref},
      ${input.entityType.slice(0, 60)},
      ${input.entityId ?? null}::uuid,
      ${input.dedupeKey.slice(0, 180)},
      ${safeGroupCount}::integer,
      ${input.actorId ?? null}::uuid,
      ${[...allowedRoles]}::user_role[]
    ) AS id
  `;

  return Array.isArray(rows) ? (rows[0]?.id ?? null) : null;
}

/** Resolve pendências abertas para todos os destinatários da organização alvo. */
export async function resolveNotificationsInTx(
  tx: TenantTransaction,
  input: ResolveNotificationInput,
): Promise<number> {
  if (typeof tx.$queryRaw !== 'function') return 0;
  const rows = await tx.$queryRaw<Array<{ count: number }>>`
    SELECT public.resolve_notifications_in_tx(
      ${input.targetOrganizationId}::uuid,
      ${input.dedupeKey.slice(0, 180)},
      ${input.resolvedBy}::uuid
    ) AS count
  `;

  return Array.isArray(rows) ? Number(rows[0]?.count ?? 0) : 0;
}
