import { toNumber } from '@/modules/billing/server/amount';
import {
  canActorSendComodatoBoleto,
  canConfirmComodatoPayment,
  canReportComodatoPayment,
  canSendComodatoBoleto,
  resolveComodatoInstallmentStep,
} from '@/modules/billing/domain/comodato-manual-workflow-rules';
import type { Session } from '@/server/session';
import type { ScopedComodatoInstallmentDto, ScopedComodatoRowDto } from './comodato-admin-types';

export type { ScopedComodatoInstallmentDto, ScopedComodatoRowDto } from './comodato-admin-types';

type RawInstallment = {
  readonly id: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly status: string;
  readonly amount: unknown;
  readonly dueDate: Date;
  readonly boletoSentAt: Date | null;
  readonly boletoReference: string | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly paidAt: Date | null;
};

type RawComodatoRow = {
  readonly id: string;
  readonly equipmentRequestId: string | null;
  readonly organizationId: string;
  readonly managerId: string | null;
  readonly productId: string;
  readonly quantity: number;
  readonly totalAmount: unknown;
  readonly installmentsCount: number;
  readonly status: string;
  readonly product: { readonly code: string; readonly name: string };
  readonly installments: readonly RawInstallment[];
  readonly inventoryLinks?: readonly {
    readonly status: string;
    readonly inventory: { readonly serialNumber: string };
  }[];
};

const toIso = (date: Date | null | undefined): string | null => (date ? date.toISOString() : null);

function mapInstallment(
  inst: RawInstallment,
  session: Session,
  actorCanSend: boolean,
): ScopedComodatoInstallmentDto {
  return {
    id: inst.id,
    installmentNumber: inst.installmentNumber,
    totalInstallments: inst.totalInstallments,
    amount: toNumber(inst.amount as Parameters<typeof toNumber>[0]),
    dueDate: inst.dueDate.toISOString(),
    status: inst.status,
    boletoSentAt: toIso(inst.boletoSentAt),
    boletoReference: inst.boletoReference,
    integratorReportedPaidAt: toIso(inst.integratorReportedPaidAt),
    paidAt: toIso(inst.paidAt),
    step: resolveComodatoInstallmentStep(inst),
    canSendBoleto: actorCanSend && canSendComodatoBoleto(inst),
    canReportPayment: session.scope === 'INTEGRADOR' && canReportComodatoPayment(inst),
    canConfirmPayment: session.scope === 'SUPORTE' && canConfirmComodatoPayment(inst),
  };
}

export function toScopedComodatoRowDto(
  row: RawComodatoRow,
  session: Session,
  orgNames: ReadonlyMap<string, string>,
  reqCodes: ReadonlyMap<string, string>,
): ScopedComodatoRowDto {
  const actorCanSend = canActorSendComodatoBoleto({
    actorScope: session.scope, actorOrgId: session.organizationId, managerId: row.managerId,
  });
  const installments = row.installments.map((inst) => mapInstallment(inst, session, actorCanSend));
  const paidInstallmentsCount = installments.filter((inst) => inst.status === 'PAGA').length;
  const activeInstallment = installments.find((inst) => inst.status !== 'PAGA') ?? installments[0] ?? null;
  const linkedSerials = (row.inventoryLinks ?? [])
    .filter((link): link is { status: 'RESERVED' | 'ACTIVE'; inventory: { serialNumber: string } } =>
      link.status === 'RESERVED' || link.status === 'ACTIVE',
    )
    .map((link) => ({ serialNumber: link.inventory.serialNumber, linkStatus: link.status }));

  return {
    id: row.id,
    equipmentRequestId: row.equipmentRequestId,
    requestCode: row.equipmentRequestId ? (reqCodes.get(row.equipmentRequestId) ?? null) : null,
    integratorOrgId: row.organizationId,
    integratorName: orgNames.get(row.organizationId) ?? 'Integrador',
    managerId: row.managerId,
    productId: row.productId,
    productCode: row.product.code,
    productName: row.product.name,
    quantity: row.quantity,
    totalAmount: toNumber(row.totalAmount as Parameters<typeof toNumber>[0]),
    installmentsCount: row.installmentsCount,
    paidInstallmentsCount,
    status: row.status,
    linkedSerials,
    installments,
    activeInstallment,
  };
}
