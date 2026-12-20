import { executeTenantTransaction } from '@/server/tenant-transaction';
import { decryptField } from '@/lib/encrypt';
import type { Session } from '@/server/session';
import { buildWhatsAppChargeMessage } from '@/modules/billing/domain/integrator-asaas-rules';
import { createCustomer } from './integrator-asaas-payment-client';
import type { AsaasEnvironment } from './integrator-asaas-http';

export type ChargeLinkResult = {
  readonly chargeId: string;
  readonly invoiceUrl: string;
  readonly installmentLabel: string;
  readonly whatsappMessage: string;
  readonly reused: boolean;
};

export function resolveAnchorDate(
  items: readonly { readonly enabledAt: Date | null }[],
  accountCreatedAt: Date,
): Date {
  const dates = items
    .map((entry) => entry.enabledAt)
    .filter((dt): dt is Date => dt !== null)
    .sort((first, second) => first.getTime() - second.getTime());
  return dates[0] ?? accountCreatedAt;
}

export async function ensureAsaasCustomerForAccount(input: {
  readonly session: Session;
  readonly asaasAccountId: string;
  readonly environment: AsaasEnvironment;
  readonly apiKeyEncrypted: string;
  readonly consumerAccountId: string;
  readonly consumerName: string;
  readonly cpfCnpj: string;
  readonly email?: string | null;
  readonly phone?: string | null;
}): Promise<string> {
  const existing = await executeTenantTransaction(input.session, 'billing:manage', (tx) =>
    tx.integratorAsaasCustomer.findUnique({
      where: {
        asaasAccountId_consumerAccountId: {
          asaasAccountId: input.asaasAccountId,
          consumerAccountId: input.consumerAccountId,
        },
      },
      select: { asaasCustomerId: true },
    }),
  );
  if (existing) return existing.asaasCustomerId;

  const created = await createCustomer(input.environment, decryptField(input.apiKeyEncrypted), {
    name: input.consumerName,
    cpfCnpj: input.cpfCnpj,
    email: input.email,
    phone: input.phone,
    externalReference: input.consumerAccountId,
  });

  await executeTenantTransaction(input.session, 'billing:manage', (tx) =>
    tx.integratorAsaasCustomer.upsert({
      where: {
        asaasAccountId_consumerAccountId: {
          asaasAccountId: input.asaasAccountId,
          consumerAccountId: input.consumerAccountId,
        },
      },
      create: {
        organizationId: input.session.organizationId,
        asaasAccountId: input.asaasAccountId,
        consumerAccountId: input.consumerAccountId,
        asaasCustomerId: created.id,
      },
      update: { asaasCustomerId: created.id },
    }),
  );
  return created.id;
}

export function buildChargeLinkResult(input: {
  readonly chargeId: string;
  readonly invoiceUrl: string;
  readonly installmentLabel: string;
  readonly integratorName: string;
  readonly consumerName: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly period: string;
  readonly amount: number;
  readonly itemsSummary: string;
  readonly reused: boolean;
}): ChargeLinkResult {
  return {
    chargeId: input.chargeId,
    invoiceUrl: input.invoiceUrl,
    installmentLabel: input.installmentLabel,
    whatsappMessage: buildWhatsAppChargeMessage(input),
    reused: input.reused,
  };
}
