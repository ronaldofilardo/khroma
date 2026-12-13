import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';

const TRACKED_ACTIONS = [
  'ENABLE_CONTRACT_ASSET',
  'DISABLE_CONTRACT_ASSET',
  'CREATE_CRM_BASE_LICENSE',
  'ENABLE_CRM_BASE_LICENSE',
  'DISABLE_CRM_BASE_LICENSE',
  'CREATE_CONTRACT_ASSET',
  'UPDATE_CONTRACT_ASSET',
  'DELETE_CONTRACT_ASSET',
  'CREATE_EQUIPMENT_KIT',
  'APPEND_EQUIPMENT_KIT',
  'REPLACE_KIT_EQUIPMENT',
  'ASSIGN_HARDWARE_SERIAL',
  'CREATE_NON_KHROMA_EQUIPMENT',
] as const;

const ACTION_LABELS: Readonly<Record<string, string>> = {
  ENABLE_CONTRACT_ASSET: 'Licença habilitada',
  DISABLE_CONTRACT_ASSET: 'Licença desabilitada',
  CREATE_CRM_BASE_LICENSE: 'Licença CRM criada',
  ENABLE_CRM_BASE_LICENSE: 'Licença CRM habilitada',
  DISABLE_CRM_BASE_LICENSE: 'Licença CRM desabilitada',
  CREATE_CONTRACT_ASSET: 'Produto/serviço adicionado',
  UPDATE_CONTRACT_ASSET: 'Produto/serviço atualizado',
  DELETE_CONTRACT_ASSET: 'Produto/serviço removido',
  CREATE_EQUIPMENT_KIT: 'Kit de equipamentos criado',
  APPEND_EQUIPMENT_KIT: 'Equipamento adicionado ao kit',
  REPLACE_KIT_EQUIPMENT: 'Equipamento substituído no kit',
  ASSIGN_HARDWARE_SERIAL: 'Serial de equipamento vinculado',
  CREATE_NON_KHROMA_EQUIPMENT: 'Equipamento próprio cadastrado',
};

export interface IntegratorChangeDto {
  readonly id: string;
  readonly createdAt: string;
  readonly organizationId: string;
  readonly organizationName: string;
  readonly action: string;
  readonly actionLabel: string;
  readonly entityType: string;
}

/** Lista alterações de produtos, serviços e licenças feitas por integradores. */
export async function listIntegratorChanges(
  session: Session,
  integratorId?: string,
  limit = 50,
): Promise<IntegratorChangeDto[]> {
  assertAuthorized(session, 'organization:read');
  const safeLimit = Math.min(Math.max(limit, 1), 100);

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    let targetOrgIds: string[] | undefined;
    if (session.scope === 'INTEGRADOR') {
      targetOrgIds = [session.organizationId];
    } else if (session.scope === 'GESTOR') {
      const managed = await tx.organization.findMany({
        where: { managerId: session.organizationId, deletedAt: null },
        select: { id: true },
      });
      const managedIds = managed.map((org) => org.id);
      if (integratorId && !managedIds.includes(integratorId)) {
        throw new ForbiddenError('Integrador fora da sua carteira.');
      }
      targetOrgIds = integratorId ? [integratorId] : managedIds;
      if (targetOrgIds.length === 0) return [];
    } else if (integratorId) {
      targetOrgIds = [integratorId];
    }

    const logs = await tx.auditLog.findMany({
      where: {
        action: { in: [...TRACKED_ACTIONS] },
        ...(targetOrgIds ? { organizationId: { in: targetOrgIds } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: safeLimit,
      select: { id: true, createdAt: true, organizationId: true, action: true, entityType: true },
    });

    const orgIds = [...new Set(logs.map((entry) => entry.organizationId).filter(Boolean) as string[])];
    const orgs = orgIds.length > 0
      ? await tx.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } })
      : [];
    const orgNames = new Map(orgs.map((org) => [org.id, org.name]));

    return logs.map((entry) => ({
      id: entry.id,
      createdAt: entry.createdAt.toISOString(),
      organizationId: entry.organizationId ?? '',
      organizationName: (entry.organizationId ? orgNames.get(entry.organizationId) : undefined) ?? 'Integrador',
      action: entry.action,
      actionLabel: ACTION_LABELS[entry.action] ?? entry.action,
      entityType: entry.entityType,
    }));
  });
}
