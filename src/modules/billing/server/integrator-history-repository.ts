import type { TenantTransaction } from '@/server/tenant-transaction';
import { INTEGRATOR_ASAAS_EXCLUDED_AUDIT_ACTIONS, type IntegratorHistoryTab } from './integrator-history-types';

const PAGE_SIZE = 25;

export async function findIntegratorHeaderRaw(tx: TenantTransaction, integratorId: string) {
  const org = await tx.organization.findFirst({
    where: {
      id: integratorId,
      kind: 'PARCEIRA',
      deletedAt: null,
      users: { some: { role: 'INTEGRADOR', deletedAt: null } },
    },
    select: {
      id: true,
      name: true,
      inCustody: true,
      settlementDay: true,
      manager: { select: { name: true } },
      users: { where: { deletedAt: null }, select: { fullName: true, email: true, role: true, status: true } },
    },
  });
  if (!org) return null;

  const auditWhere = {
    action: { notIn: [...INTEGRATOR_ASAAS_EXCLUDED_AUDIT_ACTIONS] },
    OR: [{ organizationId: integratorId }, { entityType: 'Organization', entityId: integratorId }],
  };
  const activationWhere = {
    organizationId: integratorId,
    channel: { not: 'INTEGRADOR_ASAAS' as const },
    deletedAt: null,
    OR: [{ confirmedBy: { not: null } }, { boletoSentAt: { not: null } }],
  };

  const [activeBlock, auditCount, activationCount, closingCount, chargeCount, blockCount, requestCount] =
    await Promise.all([
      tx.accessBlock.findFirst({ where: { organizationId: integratorId, scope: 'INTEGRADOR', endedAt: null }, select: { id: true } }),
      tx.auditLog.count({ where: auditWhere }),
      tx.charge.count({ where: activationWhere }),
      tx.closingReport.count({ where: { organizationId: integratorId } }),
      tx.charge.count({ where: { organizationId: integratorId, channel: { not: 'INTEGRADOR_ASAAS' }, deletedAt: null } }),
      tx.accessBlock.count({ where: { organizationId: integratorId } }),
      tx.equipmentRequest.count({ where: { requesterOrgId: integratorId, deletedAt: null } }),
    ]);

  return {
    org,
    isBlocked: activeBlock !== null,
    counts: {
      auditoria: auditCount,
      ativacoes: activationCount,
      fechamentos: closingCount,
      cobrancas: chargeCount,
      bloqueios: blockCount,
      equipamentos: requestCount,
    },
  };
}

export async function queryIntegratorHistoryTabRaw(
  tx: TenantTransaction,
  integratorId: string,
  tab: IntegratorHistoryTab,
  page: number,
) {
  const skip = (page - 1) * PAGE_SIZE;
  const take = PAGE_SIZE;

  if (tab === 'auditoria') {
    const where = {
      action: { notIn: [...INTEGRATOR_ASAAS_EXCLUDED_AUDIT_ACTIONS] },
      OR: [{ organizationId: integratorId }, { entityType: 'Organization', entityId: integratorId }],
    };
    const [rows, total] = await Promise.all([
      tx.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take }),
      tx.auditLog.count({ where }),
    ]);
    return { tab, total, pageSize: PAGE_SIZE, rows };
  }

  if (tab === 'ativacoes' || tab === 'cobrancas') {
    const where =
      tab === 'ativacoes'
        ? { organizationId: integratorId, channel: { not: 'INTEGRADOR_ASAAS' as const }, deletedAt: null, OR: [{ confirmedBy: { not: null } }, { boletoSentAt: { not: null } }] }
        : { organizationId: integratorId, channel: { not: 'INTEGRADOR_ASAAS' as const }, deletedAt: null };
    const [charges, total, comodatos] = await Promise.all([
      tx.charge.findMany({
        where,
        include: { consumerAccount: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      tx.charge.count({ where }),
      tab === 'cobrancas'
        ? tx.comodatoCharge.findMany({
            where: { organizationId: integratorId, deletedAt: null },
            include: { product: { select: { name: true } } },
            orderBy: { createdAt: 'desc' },
            take,
          })
        : Promise.resolve([]),
    ]);
    return { tab, total, pageSize: PAGE_SIZE, charges, comodatos };
  }

  if (tab === 'fechamentos') {
    const where = { organizationId: integratorId };
    const [reports, total] = await Promise.all([
      tx.closingReport.findMany({
        where,
        include: {
          _count: { select: { lines: true, complementCharges: true } },
          disputes: { where: { status: 'ABERTA' }, select: { id: true } },
        },
        orderBy: [{ period: 'desc' }, { version: 'desc' }],
        skip,
        take,
      }),
      tx.closingReport.count({ where }),
    ]);
    return { tab, total, pageSize: PAGE_SIZE, reports };
  }

  if (tab === 'bloqueios') {
    const where = { organizationId: integratorId };
    const [blocks, total] = await Promise.all([
      tx.accessBlock.findMany({ where, orderBy: { startedAt: 'desc' }, skip, take }),
      tx.accessBlock.count({ where }),
    ]);
    return { tab, total, pageSize: PAGE_SIZE, blocks };
  }

  const [requests, total, movements] = await Promise.all([
    tx.equipmentRequest.findMany({
      where: { requesterOrgId: integratorId, deletedAt: null },
      include: { product: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    }),
    tx.equipmentRequest.count({ where: { requesterOrgId: integratorId, deletedAt: null } }),
    tx.equipmentMovement.findMany({
      where: { OR: [{ fromOrgId: integratorId }, { toOrgId: integratorId }] },
      orderBy: { occurredAt: 'desc' },
      take,
    }),
  ]);
  return { tab: 'equipamentos' as const, total, pageSize: PAGE_SIZE, requests, movements };
}
