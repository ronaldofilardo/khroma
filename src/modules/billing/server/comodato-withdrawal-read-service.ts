import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { toNumber } from '@/modules/billing/server/amount';
import { isWithdrawalOverdue, type WithdrawalStatus } from '@/modules/billing/domain/comodato-withdrawal-rules';

export interface ComodatoWithdrawalRowDto {
  readonly id: string;
  readonly inventoryId: string;
  readonly serialNumber: string;
  readonly productName: string;
  readonly status: WithdrawalStatus;
  readonly remainingInstallments: number;
  readonly installmentAmount: number;
  readonly returnDeadlineAt: string;
  readonly penaltyAmount: number | null;
  readonly isOverdue: boolean;
}

export interface WithdrawableInventoryDto {
  readonly id: string;
  readonly serialNumber: string;
  readonly productName: string;
}

export interface ComodatoWithdrawalsPayload {
  readonly withdrawals: readonly ComodatoWithdrawalRowDto[];
  readonly withdrawableInventories: readonly WithdrawableInventoryDto[];
}

export async function queryComodatoWithdrawalsTx(
  tx: TenantTransaction,
  session: Session,
): Promise<ComodatoWithdrawalsPayload> {
  const now = new Date();
  const rows = await tx.comodatoWithdrawal.findMany({
    orderBy: [{ status: 'asc' }, { returnDeadlineAt: 'asc' }],
    take: 100,
    select: {
      id: true,
      inventoryId: true,
      status: true,
      remainingInstallments: true,
      installmentAmount: true,
      returnDeadlineAt: true,
      penaltyAmount: true,
      inventory: { select: { serialNumber: true, product: { select: { name: true } } } },
    },
  });

  const withdrawals: ComodatoWithdrawalRowDto[] = rows.map((row) => ({
    id: row.id,
    inventoryId: row.inventoryId,
    serialNumber: row.inventory.serialNumber,
    productName: row.inventory.product.name,
    status: row.status as WithdrawalStatus,
    remainingInstallments: row.remainingInstallments,
    installmentAmount: toNumber(row.installmentAmount),
    returnDeadlineAt: row.returnDeadlineAt.toISOString(),
    penaltyAmount: row.penaltyAmount !== null ? toNumber(row.penaltyAmount) : null,
    isOverdue: row.status === 'AGUARDANDO_DESTINO' && isWithdrawalOverdue(row.returnDeadlineAt, now),
  }));

  const canStart = session.scope === 'INTEGRADOR' || session.scope === 'SUPORTE';
  const activeLinks = canStart
    ? await tx.comodatoChargeInventory.findMany({
        where: { status: 'ACTIVE' },
        take: 100,
        select: {
          inventory: { select: { id: true, serialNumber: true, product: { select: { name: true } } } },
        },
      })
    : [];

  return {
    withdrawals,
    withdrawableInventories: activeLinks.map((entry) => ({
      id: entry.inventory.id,
      serialNumber: entry.inventory.serialNumber,
      productName: entry.inventory.product.name,
    })),
  };
}

/** Lista retiradas de comodato e equipamentos elegíveis para retirada (SUPORTE, GESTOR, INTEGRADOR). */
export async function listComodatoWithdrawals(session: Session): Promise<ComodatoWithdrawalsPayload> {
  assertAuthorized(session, 'billing:read');
  if (session.scope !== 'SUPORTE' && session.scope !== 'GESTOR' && session.scope !== 'INTEGRADOR') {
    throw new ForbiddenError('Perfil não autorizado a consultar retiradas de comodato.');
  }
  return executeTenantTransaction(session, 'billing:read', (tx) => queryComodatoWithdrawalsTx(tx, session));
}
