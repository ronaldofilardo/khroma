import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { ValidationError } from '@/server/errors';
import { canSimulateAsaasBoleto } from './asaas-charge-creator';
import { resolveComodatoChargePricing } from './comodato-charge-pricing';
import { findExistingActiveComodato } from './comodato-charge-idempotency';
import { buildComodatoInstallments, validateComodatoEmissionInput } from '@/modules/billing/domain/comodato-charge-rules';

type EmitComodatoChargeInput = {
  readonly payerOrgId: string;
  readonly managerId?: string | null;
  readonly equipmentRequestId?: string | null;
  readonly dispatchDocumentId?: string | null;
  readonly consumerAccountId?: string | null;
  readonly contractItemId?: string | null;
  readonly activationChargeId?: string | null;
  readonly inventoryId?: string | null;
  readonly productId: string;
  readonly quantity: number;
  readonly actorId: string;
  readonly now?: Date;
};

async function linkInventoryIfProvided(
  tx: Prisma.TransactionClient,
  comodatoChargeId: string,
  inventoryId?: string | null,
): Promise<void> {
  if (!inventoryId || typeof tx.comodatoChargeInventory?.upsert !== 'function') return;
  await tx.comodatoChargeInventory.upsert({
    where: { comodatoChargeId_inventoryId: { comodatoChargeId, inventoryId } },
    create: { comodatoChargeId, inventoryId, status: 'ACTIVE' },
    update: { status: 'ACTIVE', replacedAt: null },
  });
}

function toComodatoCreateData(
  input: EmitComodatoChargeInput,
  payerOrg: { readonly id: string; readonly managerId: string | null },
  productId: string,
  totalAmount: number,
  installments: ReturnType<typeof buildComodatoInstallments>,
) {
  const managerId = input.managerId ?? payerOrg.managerId ?? null;
  return {
    organizationId: payerOrg.id, managerId, equipmentRequestId: input.equipmentRequestId ?? null,
    dispatchDocumentId: input.dispatchDocumentId ?? null, consumerAccountId: input.consumerAccountId ?? null,
    contractItemId: input.contractItemId ?? null, activationChargeId: input.activationChargeId ?? null,
    productId, quantity: input.quantity, totalAmount, installmentsCount: installments.length,
    channel: 'ASAAS' as const, status: 'EMITIDA' as const, createdBy: input.actorId, updatedBy: input.actorId,
    installments: {
      create: installments.map((inst) => ({
        organizationId: payerOrg.id, managerId, installmentNumber: inst.installmentNumber,
        totalInstallments: inst.totalInstallments, dueDate: inst.dueDate, amount: inst.amount,
        status: 'EMITIDA' as const, asaasChargeId: canSimulateAsaasBoleto() ? `asaas_sim_${randomUUID()}` : null,
      })),
    },
  };
}

/**
 * Emite boleto parcelado de comodato (B2B Suporte -> Integrador, canal Asaas)
 * com guarda de idempotência por S/N, ativo e solicitação (R-47).
 */
export async function emitComodatoChargeInTx(
  tx: Prisma.TransactionClient,
  input: EmitComodatoChargeInput,
): Promise<string | null> {
  if (typeof tx.comodatoCharge?.create !== 'function') return null;
  const existingId = await findExistingActiveComodato(tx, input);
  if (existingId) return existingId;

  const [product, payerOrg] = await Promise.all([
    tx.product.findUnique({
      where: { id: input.productId },
      select: { id: true, isHardware: true, equipmentPrice: true, comodatoMonths: true, licensePrices: { orderBy: { validFrom: 'desc' } } },
    }),
    tx.organization.findUnique({ where: { id: input.payerOrgId }, select: { id: true, isDistributor: true, managerId: true } }),
  ]);
  if (!product || !payerOrg) return null;

  const now = input.now ?? new Date();
  const pricing = await resolveComodatoChargePricing(tx, product, input.equipmentRequestId, now, input.consumerAccountId);
  if (!pricing) return null;

  const check = validateComodatoEmissionInput({
    isHardware: product.isHardware, equipmentPrice: pricing.unitPrice, comodatoMonths: pricing.installmentsCount,
    quantity: input.quantity, payerIsDistributor: payerOrg.isDistributor,
  });
  if (!check.valid) throw new ValidationError(check.error ?? 'Dados de comodato inválidos.');

  const totalAmount = Math.round(pricing.unitPrice * input.quantity * 100) / 100;
  const installments = buildComodatoInstallments(totalAmount, pricing.installmentsCount, now);

  const created = await tx.comodatoCharge.create({
    data: toComodatoCreateData(input, payerOrg, product.id, totalAmount, installments),
    select: { id: true },
  });

  await linkInventoryIfProvided(tx, created.id, input.inventoryId);
  await recordAudit(tx as unknown as TenantTransaction, input.actorId, payerOrg.id, {
    action: 'EMIT_COMODATO_CHARGE', entityType: 'ComodatoCharge', entityId: created.id,
    after: { productId: product.id, quantity: input.quantity, totalAmount, installmentsCount: pricing.installmentsCount },
  });
  return created.id;
}
