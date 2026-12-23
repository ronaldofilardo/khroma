import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { isOpenCharge } from '@/modules/billing/domain/activation-charge-rules';
import { chargeIdInputSchema } from '@/modules/billing/types';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { ensureGlobalAsaasCustomerForOrg } from '@/modules/billing/server/asaas-global-customer-resolver';
import { createAsaasBoletoWithDetails } from '@/modules/billing/server/asaas-charge-creator';
import type { Session } from '@/server/session';

export type GenerateActivationAsaasBoletoResult = {
  readonly chargeId: string;
  readonly asaasChargeId: string;
  readonly asaasInvoiceUrl: string | null;
  readonly alreadyGenerated: boolean;
};

const CHARGE_SELECT = {
  id: true, organizationId: true, status: true, channel: true, totalAmount: true,
  dueDate: true, boletoSentAt: true, boletoReference: true, asaasChargeId: true, asaasInvoiceUrl: true,
} as const;

function resolveEffectiveDueDate(dueDate: Date): Date {
  const todayIso = new Date().toISOString().slice(0, 10);
  return dueDate.toISOString().slice(0, 10) < todayIso ? new Date(`${todayIso}T00:00:00.000Z`) : dueDate;
}

/**
 * Emissão de boleto no Asaas global para a cobrança da 1ª licença (3 fases, R-40):
 * A) leitura curta com RLS; B) HTTP fora da transação; C) gravação atômica + auditoria.
 */
export async function generateActivationAsaasBoleto(
  session: Session,
  rawInput: unknown,
): Promise<GenerateActivationAsaasBoletoResult> {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = chargeIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para gerar boleto Asaas.', { chargeId: ['ID de cobrança inválido.'] });
  }

  const charge = await executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const row = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, organizationId: session.organizationId, deletedAt: null },
      select: CHARGE_SELECT,
    });
    if (!row) throw new NotFoundError('Cobrança não encontrada.');
    if (row.channel === 'INTEGRADOR_ASAAS') throw new ValidationError('Parcela do Asaas próprio do integrador não usa boleto global.');
    if (row.asaasChargeId) return row;
    if (!isOpenCharge(row.status)) throw new ConflictError('Cobrança não está em aberto.');
    if (row.boletoSentAt === null) throw new ConflictError('Aguardando o envio do boleto pelo SUPORTE.');
    return row;
  });

  if (charge.asaasChargeId) {
    return { chargeId: charge.id, asaasChargeId: charge.asaasChargeId, asaasInvoiceUrl: charge.asaasInvoiceUrl, alreadyGenerated: true };
  }

  const amount = Number(String(charge.totalAmount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ValidationError('Valor da cobrança inválido para emissão de boleto no Asaas.');
  }

  const asaasCustomerId = await ensureGlobalAsaasCustomerForOrg(charge.organizationId);
  const created = await createAsaasBoletoWithDetails({
    amount,
    dueDate: resolveEffectiveDueDate(charge.dueDate),
    description: `1ª licença KHROMA — ${charge.boletoReference ?? charge.id.slice(0, 8)}`,
    externalReference: charge.id,
    asaasCustomerId,
  });
  const boletoUrl = created.bankSlipUrl ?? created.invoiceUrl;

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const updated = await tx.charge.updateMany({
      where: { id: charge.id, organizationId: charge.organizationId, asaasChargeId: null },
      data: { asaasChargeId: created.id, asaasInvoiceUrl: boletoUrl, boletoReference: charge.boletoReference ?? created.id },
    });
    if (updated.count === 0) {
      const latest = await tx.charge.findFirst({ where: { id: charge.id, organizationId: charge.organizationId }, select: { asaasChargeId: true, asaasInvoiceUrl: true } });
      await recordAudit(tx, session.userId, charge.organizationId, {
        action: 'ORPHAN_ACTIVATION_ASAAS_BOLETO', entityType: 'Charge', entityId: charge.id, after: { orphanAsaasChargeId: created.id },
      });
      return { chargeId: charge.id, asaasChargeId: latest?.asaasChargeId ?? created.id, asaasInvoiceUrl: latest?.asaasInvoiceUrl ?? boletoUrl, alreadyGenerated: true };
    }
    await recordAudit(tx, session.userId, charge.organizationId, {
      action: 'GENERATE_ACTIVATION_ASAAS_BOLETO', entityType: 'Charge', entityId: charge.id,
      before: { asaasChargeId: null, asaasInvoiceUrl: null }, after: { asaasChargeId: created.id, asaasInvoiceUrl: boletoUrl },
    });
    return { chargeId: charge.id, asaasChargeId: created.id, asaasInvoiceUrl: boletoUrl, alreadyGenerated: false };
  });
}
