import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { resolveComodatoChargePricing } from './comodato-charge-pricing';
import {
  buildComodatoInstallments,
  validateComodatoEmissionInput,
} from '@/modules/billing/domain/comodato-charge-rules';

type EmitComodatoChargeInput = {
  readonly payerOrgId: string;
  readonly managerId?: string | null;
  readonly equipmentRequestId?: string | null;
  readonly dispatchDocumentId?: string | null;
  readonly productId: string;
  readonly quantity: number;
  readonly actorId: string;
  readonly now?: Date;
};

async function findActiveComodatoByRequest(
  tx: Prisma.TransactionClient,
  equipmentRequestId?: string | null,
): Promise<string | null> {
  if (!equipmentRequestId || typeof tx.comodatoCharge?.findFirst !== 'function') return null;
  const existing = await tx.comodatoCharge.findFirst({
    where: { equipmentRequestId, status: { not: 'CANCELADA' }, deletedAt: null },
    select: { id: true },
  });
  return existing?.id ?? null;
}

/**
 * Emite boleto parcelado de comodato (B2B Suporte -> Integrador, canal Asaas)
 * com guarda de idempotência por `equipmentRequestId` (R-47).
 */
export async function emitComodatoChargeInTx(
  tx: Prisma.TransactionClient,
  input: EmitComodatoChargeInput,
): Promise<string | null> {
  if (typeof tx.comodatoCharge?.create !== 'function') return null;
  const existingId = await findActiveComodatoByRequest(tx, input.equipmentRequestId);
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
  const pricing = await resolveComodatoChargePricing(tx, product, input.equipmentRequestId, now);
  if (!pricing) return null;

  const { unitPrice, installmentsCount } = pricing;
  const check = validateComodatoEmissionInput({
    isHardware: product.isHardware, equipmentPrice: unitPrice, comodatoMonths: installmentsCount,
    quantity: input.quantity, payerIsDistributor: payerOrg.isDistributor,
  });
  if (!check.valid) throw new Error(check.error);

  const totalAmount = Math.round(unitPrice * input.quantity * 100) / 100;
  const installments = buildComodatoInstallments(totalAmount, installmentsCount, now);
  const managerId = input.managerId ?? payerOrg.managerId ?? null;

  const created = await tx.comodatoCharge.create({
    data: {
      organizationId: payerOrg.id, managerId, equipmentRequestId: input.equipmentRequestId ?? null,
      dispatchDocumentId: input.dispatchDocumentId ?? null, productId: product.id, quantity: input.quantity,
      totalAmount, installmentsCount, channel: 'ASAAS', status: 'EMITIDA',
      createdBy: input.actorId, updatedBy: input.actorId,
      installments: {
        create: installments.map((inst) => ({
          organizationId: payerOrg.id, managerId, installmentNumber: inst.installmentNumber,
          totalInstallments: inst.totalInstallments, dueDate: inst.dueDate, amount: inst.amount,
          status: 'EMITIDA', asaasChargeId: `asaas_sim_${randomUUID()}`,
        })),
      },
    },
    select: { id: true },
  });

  await recordAudit(tx as unknown as TenantTransaction, input.actorId, payerOrg.id, {
    action: 'EMIT_COMODATO_CHARGE',
    entityType: 'ComodatoCharge',
    entityId: created.id,
    after: { productId: product.id, quantity: input.quantity, totalAmount, installmentsCount },
  });
  return created.id;
}
