import type { TenantTransaction } from '@/server/tenant-transaction';
import { buildAgingBuckets } from '@/modules/billing/domain/comodato-aging-rules';
import { roundAmount, toNumber } from '@/modules/billing/domain/decimal-rules';
import type {
  ExecutiveSimulatorDefaults,
  ExecutiveWithdrawalRow,
} from './executive-dashboard-types';

const EXCLUDED_CHARGE_STATUSES = ['CANCELADA', 'ESTORNADA'] as const;

export async function queryComodatoExecutiveTx(tx: TenantTransaction, referenceDate: Date) {
  const monthStart = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() + 1, 1));

  const [openInstallments, monthInstallments, inventoryGroups, withdrawals, openPurchaseOrdersCount] =
    await Promise.all([
      tx.comodatoInstallment.findMany({
        where: { status: { in: ['EMITIDA', 'VENCIDA'] } },
        select: { dueDate: true, amount: true },
        take: 2000,
      }),
      tx.comodatoInstallment.aggregate({
        where: {
          dueDate: { gte: monthStart, lt: monthEnd },
          status: { notIn: [...EXCLUDED_CHARGE_STATUSES] },
        },
        _sum: { amount: true },
      }),
      tx.comodatoChargeInventory.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      tx.comodatoWithdrawal.findMany({
        where: { status: 'AGUARDANDO_DESTINO' },
        select: {
          id: true,
          status: true,
          remainingInstallments: true,
          installmentAmount: true,
          returnDeadlineAt: true,
          penaltyAmount: true,
        },
        orderBy: { returnDeadlineAt: 'asc' },
        take: 20,
      }),
      tx.purchaseOrder.count({
        where: { status: { in: ['RASCUNHO', 'ENVIADO', 'RECEBIMENTO_PARCIAL'] }, deletedAt: null },
      }),
    ]);

  const agingBuckets = buildAgingBuckets(
    openInstallments.map((row) => ({ dueDate: row.dueDate, amount: toNumber(row.amount) })),
    referenceDate,
  );
  const totalOpenReceivable = roundAmount(agingBuckets.reduce((sum, bucket) => sum + bucket.amount, 0));
  const overdueOver30Amount = roundAmount(
    agingBuckets
      .filter((bucket) => bucket.key === '31-60' || bucket.key === '61-90' || bucket.key === '90+')
      .reduce((sum, bucket) => sum + bucket.amount, 0),
  );

  let active = 0;
  let reserved = 0;
  let replacedRma = 0;
  for (const group of inventoryGroups) {
    if (group.status === 'ACTIVE') active = group._count._all;
    if (group.status === 'RESERVED') reserved = group._count._all;
    if (group.status === 'REPLACED_RMA') replacedRma = group._count._all;
  }

  const urgentWithdrawals: ExecutiveWithdrawalRow[] = withdrawals.map((entry) => ({
    id: entry.id,
    status: entry.status,
    remainingInstallments: entry.remainingInstallments,
    installmentAmount: roundAmount(toNumber(entry.installmentAmount)),
    returnDeadlineAt: entry.returnDeadlineAt.toISOString(),
    penaltyAmount: roundAmount(toNumber(entry.penaltyAmount ?? 0)),
  }));

  return {
    comodatoMonthlyRevenue: roundAmount(toNumber(monthInstallments._sum.amount ?? 0)),
    agingBuckets,
    totalOpenReceivable,
    overdueOver30Amount,
    inventoryCounts: { active, reserved, replacedRma },
    urgentWithdrawals,
    openPurchaseOrdersCount,
  };
}

export async function querySimulatorDefaultsTx(tx: TenantTransaction): Promise<ExecutiveSimulatorDefaults> {
  const [hardware, comodatoEntry, servicePrice, participations] = await Promise.all([
    tx.product.findFirst({
      where: { isHardware: true, hasComodato: true, active: true, deletedAt: null },
      select: { equipmentPrice: true },
      orderBy: { createdAt: 'asc' },
    }),
    tx.comodatoPriceEntry.findFirst({
      where: { price24: { not: null } },
      select: { price24: true },
      orderBy: { createdAt: 'desc' },
    }),
    tx.licensePrice.findFirst({
      where: { validTo: null },
      select: { amount: true },
      orderBy: { validFrom: 'desc' },
    }),
    tx.productParticipation.findMany({
      where: { status: 'APROVADA', validTo: null },
      select: { actor: true, sharePercent: true },
      take: 20,
    }),
  ]);

  let supplierShare = 25;
  let managerShare = 15;
  for (const part of participations) {
    if (part.actor === 'FORNECEDOR') supplierShare = toNumber(part.sharePercent);
    if (part.actor === 'GESTOR') managerShare = toNumber(part.sharePercent);
  }

  return {
    hardwareUnitCost: roundAmount(toNumber(hardware?.equipmentPrice ?? 1200)),
    comodatoMonthlyPrice: roundAmount(toNumber(comodatoEntry?.price24 ?? 80)),
    serviceMonthlyPrice: roundAmount(toNumber(servicePrice?.amount ?? 60)),
    supplierSharePercent: supplierShare,
    managerSharePercent: managerShare,
  };
}
