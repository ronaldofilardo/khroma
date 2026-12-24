import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import { maskConsumerDocument } from '@/modules/contracts/server/consumer-document-mask';
import { extractPhoneDdd } from '@/modules/hierarchy/domain/ddd-region-rules';
import { extractGpsSummary, summarizeAccountContracts } from '@/modules/hierarchy/server/support-overview-mapper';
import {
  calculateChargeDaysOverdue,
  classifyOverdueBucket,
  resolvePaymentOriginLabel,
  type OverdueBucket,
  type PaymentOriginLabel,
} from '@/modules/billing/domain/gestor-overdue-rules';
import { queryChargeHealthRows } from '@/modules/billing/server/gestor-health-repository';
import type { Session } from '@/server/session';

export type GestorConsumerInstallmentDto = {
  readonly id: string;
  readonly installmentLabel: string | null;
  readonly installmentNumber: number | null;
  readonly totalInstallments: number | null;
  readonly period: string;
  readonly dueDate: string;
  readonly status: string;
  readonly daysOverdue: number;
  readonly overdueBucket: OverdueBucket;
  readonly paidAt: string | null;
  readonly paymentOrigin: PaymentOriginLabel;
};

export type GestorConsumerSheetDto = {
  readonly updatedAtIso: string;
  readonly integratorId: string;
  readonly integratorName: string;
  readonly consumer: {
    readonly id: string; readonly name: string; readonly documentMasked: string; readonly ddd: string | null;
    readonly licensesOn: number; readonly licensesOff: number;
    readonly products: readonly string[]; readonly equipmentSerials: readonly string[];
    readonly latitude: number | null; readonly longitude: number | null;
    readonly accuracyMeters: number | null; readonly addressSnapshot: string | null; readonly installedAt: string | null;
  };
  readonly installments: readonly GestorConsumerInstallmentDto[];
};

export async function getGestorConsumerSheet(
  session: Session,
  integratorId: string,
  consumerId: string,
  now: Date = new Date(),
): Promise<GestorConsumerSheetDto> {
  assertAuthorized(session, 'billing:read');
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    throw new ForbiddenError('Acesso restrito ao Gestor ou Suporte.');
  }
  return executeTenantTransaction(session, 'billing:read', async (tx) => {
    const integrator = await tx.organization.findFirst({
      where: { id: integratorId, deletedAt: null },
      select: { id: true, name: true, managerId: true },
    });
    if (integrator === null) throw new NotFoundError('Integrador não encontrado.');
    if (session.role === 'GESTOR' && integrator.managerId !== session.organizationId) {
      throw new ForbiddenError('Integrador fora da sua carteira.');
    }
    const account = await tx.consumerAccount.findFirst({
      where: { id: consumerId, organizationId: integratorId, deletedAt: null },
      include: { items: { where: { deletedAt: null }, include: { product: { select: { name: true } } } } },
    });
    if (account === null) throw new NotFoundError('Cliente não encontrado para este integrador.');
    const allCharges = await queryChargeHealthRows(tx, [integratorId]);
    const installments = allCharges
      .filter((row) => row.consumerAccountId === consumerId)
      .sort((left, right) => right.dueDate.getTime() - left.dueDate.getTime())
      .map((row) => ({
        id: row.id, installmentLabel: row.installmentLabel,
        installmentNumber: row.installmentNumber, totalInstallments: row.totalInstallments,
        period: row.period, dueDate: row.dueDate.toISOString(), status: row.status,
        daysOverdue: calculateChargeDaysOverdue(row.status, row.dueDate, now),
        overdueBucket: classifyOverdueBucket(row.status, row.dueDate, now),
        paidAt: row.paidAt ? row.paidAt.toISOString() : null,
        paymentOrigin: resolvePaymentOriginLabel(row.settlementSource),
      }));
    return {
      updatedAtIso: now.toISOString(),
      integratorId: integrator.id,
      integratorName: integrator.name,
      consumer: {
        id: account.id, name: account.name,
        documentMasked: maskConsumerDocument(account.documentEncrypted, account.document),
        ddd: extractPhoneDdd(account.phone),
        ...summarizeAccountContracts(account.items), ...extractGpsSummary(account.items),
      },
      installments,
    };
  });
}
