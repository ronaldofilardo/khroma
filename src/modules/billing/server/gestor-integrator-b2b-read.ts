import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import { queryChargeHealthRows } from './gestor-health-repository';
import { mapIntegratorB2bSummary } from './gestor-integrator-b2b-mapper';
import type { GestorIntegratorB2bSummaryDto } from './gestor-integrator-b2b-types';

export type {
  GestorIntegratorB2bSummaryDto,
  GestorIntegratorClosingDto,
  GestorIntegratorComodatoDto,
  GestorIntegratorFirstLicenseDto,
  GestorIntegratorWithdrawalDto,
} from './gestor-integrator-b2b-types';

export async function getGestorIntegratorB2bSummary(
  session: Session,
  integratorId: string,
  now: Date = new Date(),
): Promise<GestorIntegratorB2bSummaryDto> {
  assertAuthorized(session, 'billing:read');
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao Gestor ou Suporte.');
  }

  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const allowed = await tx.organization.findFirst({
      where: {
        id: integratorId,
        kind: 'PARCEIRA',
        deletedAt: null,
        users: { some: { role: 'INTEGRADOR', deletedAt: null } },
        ...(session.role === 'GESTOR' ? { managerId: session.organizationId } : {}),
      },
      select: { id: true },
    });
    if (!allowed) throw new NotFoundError('Integrador não encontrado ou fora da sua carteira.');

    const [closings, comodatos, withdrawals, charges, consumers] = await Promise.all([
      tx.closingReport.findMany({
        where: { organizationId: integratorId, status: { notIn: ['CANCELADO', 'SUBSTITUIDO'] } },
        orderBy: [{ period: 'desc' }, { version: 'desc' }],
        take: 24,
        select: {
          id: true, period: true, version: true, status: true,
          totalAmount: true, heldAmount: true, cutoffDate: true, dueDate: true, paidAt: true,
          complementCharges: {
            orderBy: { createdAt: 'desc' },
            select: { id: true, amount: true, dueDate: true, status: true, paidAt: true },
          },
        },
      }),
      tx.comodatoCharge.findMany({
        where: { organizationId: integratorId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          product: { select: { code: true, name: true } },
          installments: {
            orderBy: { installmentNumber: 'asc' },
            select: { dueDate: true, status: true, integratorReportedPaidAt: true },
          },
        },
      }),
      tx.comodatoWithdrawal.findMany({
        where: { organizationId: integratorId },
        orderBy: [{ status: 'asc' }, { returnDeadlineAt: 'asc' }],
        take: 50,
        select: {
          id: true, status: true, remainingInstallments: true,
          installmentAmount: true, returnDeadlineAt: true, penaltyAmount: true,
          inventory: { select: { serialNumber: true, product: { select: { name: true } } } },
        },
      }),
      queryChargeHealthRows(tx, [integratorId]),
      tx.consumerAccount.findMany({
        where: { organizationId: integratorId, deletedAt: null },
        select: { id: true, name: true },
      }),
    ]);

    return mapIntegratorB2bSummary({ closings, comodatos, withdrawals, charges, consumers }, now);
  });
}
