import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { toScopedComodatoRowDto, type ScopedComodatoRowDto } from './comodato-admin-mapper';

export type { ScopedComodatoRowDto } from './comodato-admin-mapper';

const MAX_COMODATO_ROWS = 200;

export async function queryScopedComodatoChargesTx(
  tx: TenantTransaction,
  session: Session,
): Promise<ScopedComodatoRowDto[]> {
  const managedOrgs =
    session.scope === 'GESTOR'
      ? await tx.organization.findMany({
          where: { managerId: session.organizationId },
          select: { id: true, name: true },
        })
      : null;

  if (managedOrgs !== null && managedOrgs.length === 0) {
    return [];
  }

  const where =
    session.scope === 'SUPORTE'
      ? { deletedAt: null }
      : managedOrgs !== null
        ? { organizationId: { in: managedOrgs.map((org) => org.id) }, deletedAt: null }
        : { organizationId: session.organizationId, deletedAt: null };

  const rows = await tx.comodatoCharge.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: MAX_COMODATO_ROWS,
    include: {
      product: { select: { code: true, name: true } },
      installments: { orderBy: { installmentNumber: 'asc' } },
      inventoryLinks: {
        where: { status: { in: ['RESERVED', 'ACTIVE'] } },
        select: { status: true, inventory: { select: { serialNumber: true } } },
      },
    },
  });

  const orgIds = [...new Set(rows.map((row) => row.organizationId))];
  const reqIds = [...new Set(rows.map((row) => row.equipmentRequestId).filter((id): id is string => Boolean(id)))];

  const [orgs, reqs] = await Promise.all([
    managedOrgs !== null
      ? managedOrgs
      : orgIds.length > 0
        ? tx.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } })
        : [],
    reqIds.length > 0
      ? tx.equipmentRequest.findMany({ where: { id: { in: reqIds } }, select: { id: true, requestCode: true } })
      : [],
  ]);

  const orgNames = new Map(orgs.map((org) => [org.id, org.name]));
  const reqCodes = new Map(reqs.map((req) => [req.id, req.requestCode]));

  return rows.map((row) => toScopedComodatoRowDto(row, session, orgNames, reqCodes));
}

export async function listScopedComodatoCharges(session: Session): Promise<ScopedComodatoRowDto[]> {
  assertAuthorized(session, 'billing:read');

  return executeTenantTransaction(session, 'billing:read', (tx) =>
    queryScopedComodatoChargesTx(tx, session),
  );
}
