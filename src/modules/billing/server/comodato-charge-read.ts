import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';

export async function listIntegratorComodatoCharges(session: Session) {
  assertAuthorized(session, 'billing:read');

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    return tx.comodatoCharge.findMany({
      where: { organizationId: session.organizationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, code: true, name: true } },
        installments: { orderBy: { installmentNumber: 'asc' } },
        inventoryLinks: {
          where: { status: { in: ['RESERVED', 'ACTIVE'] } },
          select: { status: true, inventory: { select: { serialNumber: true } } },
        },
      },
    });
  });
}
