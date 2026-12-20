import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';

type RawAmount = number | { toString(): string } | null | undefined;

function asAmountNumber(value: RawAmount): number {
  if (typeof value === 'number') return value;
  return value == null ? 0 : Number(String(value));
}

/** Confere se o valor pago é menor que o esperado (permite juros/multa a maior; tolerância R$ 0,01). */
export function isAmountMismatch(expected: number, paid?: number): boolean {
  if (paid === undefined) return false;
  return paid + 0.01 < expected;
}

/** Registra auditoria quando o valor confirmado no Asaas é inferior ao saldo esperado no banco. */
export async function checkPaidAmountMismatch(
  tx: TenantTransaction,
  params: {
    readonly organizationId: string;
    readonly entityType: string;
    readonly entityId: string;
    readonly total: RawAmount;
    readonly held?: RawAmount;
    readonly paidValue?: number;
  },
): Promise<boolean> {
  if (params.paidValue === undefined) return false;
  const expected = Math.max(asAmountNumber(params.total) - asAmountNumber(params.held), 0);
  if (!isAmountMismatch(expected, params.paidValue)) return false;

  await recordAudit(tx, null, params.organizationId, {
    action: 'ASAAS_PAYMENT_AMOUNT_MISMATCH',
    entityType: params.entityType,
    entityId: params.entityId,
    after: { expected, paid: params.paidValue },
  });
  return true;
}
