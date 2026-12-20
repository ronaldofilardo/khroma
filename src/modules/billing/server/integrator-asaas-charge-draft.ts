import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { loadFaturableAccount } from '@/modules/billing/server/faturable';
import { buildChargeLines, toPrismaChargeItemCreates } from '@/modules/billing/server/charge-lines-builder';
import { getPeriodDueDate } from '@/modules/billing/domain/billing-rules';
import { MIN_ASAAS_CHARGE_AMOUNT, formatInstallmentLabel, resolveInstallmentNumber } from '@/modules/billing/domain/integrator-asaas-rules';
import { resolveConsumerCpfCnpj } from './integrator-asaas-document';
import { resolveAnchorDate } from './integrator-asaas-charge-support';
import type { AsaasEnvironment } from './integrator-asaas-http';

export type PreparedAsaasCharge =
  | {
      readonly reused: true; readonly chargeId: string; readonly invoiceUrl: string;
      readonly installmentLabel: string; readonly integratorName: string; readonly consumerName: string;
      readonly installmentNumber: number; readonly totalInstallments: number;
      readonly period: string; readonly amount: number; readonly itemsSummary: string;
    }
  | {
      readonly reused: false; readonly chargeId: string; readonly asaasAccountId: string;
      readonly environment: AsaasEnvironment; readonly apiKeyEncrypted: string;
      readonly consumerAccountId: string; readonly consumerName: string;
      readonly consumerEmail: string | null; readonly consumerPhone: string | null;
      readonly cpfCnpj: string; readonly integratorName: string;
      readonly installmentNumber: number; readonly totalInstallments: number;
      readonly installmentLabel: string; readonly period: string; readonly dueDate: Date;
      readonly amount: number; readonly isSandbox: boolean; readonly itemsSummary: string;
    };

export function toReusedCharge(input: {
  readonly existing: {
    readonly id: string; readonly asaasInvoiceUrl: string | null; readonly installmentLabel: string | null;
    readonly installmentNumber: number | null; readonly totalInstallments: number | null;
    readonly period: string; readonly totalAmount: unknown; readonly items: readonly { readonly description: string }[];
  };
  readonly integratorName: string; readonly consumerName: string; readonly fallbackTerm: number;
}): PreparedAsaasCharge {
  return {
    reused: true, chargeId: input.existing.id, invoiceUrl: input.existing.asaasInvoiceUrl ?? '',
    installmentLabel: input.existing.installmentLabel ?? '', integratorName: input.integratorName,
    consumerName: input.consumerName, installmentNumber: input.existing.installmentNumber ?? 1,
    totalInstallments: input.existing.totalInstallments ?? input.fallbackTerm,
    period: input.existing.period, amount: Number(String(input.existing.totalAmount)),
    itemsSummary: input.existing.items.map((entry) => entry.description).join(', '),
  };
}

export async function createOrReuseDraftCharge(
  tx: TenantTransaction,
  input: {
    readonly session: Session; readonly period: string; readonly now: Date;
    readonly org: { readonly name: string; readonly managerId: string | null };
    readonly consumer: {
      readonly id: string; readonly name: string; readonly dueDay: number; readonly contractTermMonths: number;
      readonly documentEncrypted?: string | null; readonly document?: string | null; readonly responsibleCpfEncrypted?: string | null;
      readonly email: string | null; readonly phone: string | null; readonly createdAt: Date;
      readonly items: readonly { readonly enabledAt: Date | null }[];
    };
    readonly asaasAccount: { readonly id: string; readonly environment: AsaasEnvironment; readonly apiKeyEncrypted: string };
    readonly existing: {
      readonly id: string; readonly installmentNumber: number | null; readonly totalInstallments: number | null;
      readonly installmentLabel: string | null; readonly dueDate: Date; readonly totalAmount: unknown;
      readonly isSandbox: boolean; readonly items: readonly { readonly description: string }[];
    } | null;
  },
): Promise<PreparedAsaasCharge> {
  const { session, period, now, org, consumer, asaasAccount, existing } = input;
  const cpfCnpj = resolveConsumerCpfCnpj(consumer);
  const faturable = await loadFaturableAccount(tx, session.organizationId, consumer.id, now, { excludePendingActivation: true });
  if (faturable.monthlyTotal < MIN_ASAAS_CHARGE_AMOUNT) {
    throw new ValidationError('Valor mínimo para cobrança no Asaas é R$ 5,00.');
  }
  const totalInstallments = consumer.contractTermMonths ?? 24;
  const installmentNumber = existing?.installmentNumber ?? resolveInstallmentNumber(period, resolveAnchorDate(consumer.items, consumer.createdAt));
  const installmentLabel = existing?.installmentLabel ?? formatInstallmentLabel({
    integratorName: org.name, consumerName: consumer.name, installmentNumber, totalInstallments, period,
  });
  const dueDate = existing?.dueDate ?? getPeriodDueDate(period, consumer.dueDay);
  const { lines, total } = buildChargeLines({ organizationId: session.organizationId, items: faturable.items, prices: faturable.prices, factor: 1, fee: 0 });
  const charge = existing ?? (await tx.charge.create({
    data: {
      organizationId: session.organizationId, managerId: org.managerId, consumerAccountId: consumer.id,
      period, dueDate, totalAmount: total, channel: 'INTEGRADOR_ASAAS', split: 'UNICO', status: 'EMITIDA',
      confirmedBy: null, installmentNumber, totalInstallments, installmentLabel, isSandbox: asaasAccount.environment === 'SANDBOX',
      items: { create: toPrismaChargeItemCreates(lines) },
    },
    include: { items: { where: { deletedAt: null }, select: { description: true } } },
  }));
  return {
    reused: false, chargeId: charge.id, asaasAccountId: asaasAccount.id,
    environment: asaasAccount.environment, apiKeyEncrypted: asaasAccount.apiKeyEncrypted,
    consumerAccountId: consumer.id, consumerName: consumer.name, consumerEmail: consumer.email,
    consumerPhone: consumer.phone, cpfCnpj, integratorName: org.name, installmentNumber, totalInstallments,
    installmentLabel, period, dueDate, amount: Number(String(charge.totalAmount)),
    isSandbox: charge.isSandbox, itemsSummary: charge.items.map((entry) => entry.description).join(', '),
  };
}
