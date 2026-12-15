import { Decimal } from '@prisma/client/runtime/library';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { calculateMarginBreakdown } from '@/modules/billing/domain/integrator-margin-rules';

type EligibleMarginProduct = {
  readonly id: string;
  readonly isHardware: boolean;
  readonly equipmentPrice: Decimal | null;
  readonly comodatoMonths: number | null;
  readonly licensePrices: readonly {
    readonly termMonths?: number;
    readonly amount: Decimal;
    readonly validFrom: Date;
    readonly validTo: Date | null;
  }[];
};

export async function archivePreviousActiveMargin(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  productId: string,
): Promise<void> {
  const previous = await tx.integratorMarginConfig.findFirst({
    where: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId,
      status: 'ATIVO',
      deletedAt: null,
    },
    select: { id: true },
  });
  if (!previous) return;
  await tx.integratorMarginConfig.update({
    where: { id: previous.id },
    data: { status: 'ARQUIVADO', updatedBy: session.userId },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'ARCHIVE_MARGIN_CONFIG',
    entityType: 'IntegratorMarginConfig',
    entityId: previous.id,
    before: { status: 'ATIVO' },
    after: { status: 'ARQUIVADO', reason: 'REPLACED_AT_LINK' },
  });
}

export async function createActiveMarginForProduct(
  tx: TenantTransaction,
  session: Session,
  consumerAccountId: string,
  product: EligibleMarginProduct,
  marginPercent: number,
  now: Date,
  contractTermMonths = 24,
): Promise<void> {
  const currentPrice = findCurrentLicensePrice(product.licensePrices, now, contractTermMonths);
  const khromaLicensePrice = currentPrice?.amount ?? new Decimal(0);
  const comodatoAmount =
    currentPrice === null && product.isHardware && product.equipmentPrice
      ? product.equipmentPrice.div(contractTermMonths).toDecimalPlaces(2)
      : new Decimal(0);
  const breakdown = calculateMarginBreakdown({
    khromaLicensePrice,
    comodatoAmount,
    monthlyServicesAmount: 0,
    marginPercent,
  });

  const created = await tx.integratorMarginConfig.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId,
      productId: product.id,
      khromaLicensePrice,
      comodatoAmount,
      monthlyServicesAmount: new Decimal(0),
      marginPercent: new Decimal(marginPercent.toFixed(2)),
      marginAmount: new Decimal(breakdown.marginAmount.toFixed(2)),
      finalClientAmount: new Decimal(breakdown.finalClientAmount.toFixed(2)),
      status: 'ATIVO',
      createdBy: session.userId,
      updatedBy: session.userId,
    },
  });
  await recordAudit(tx, session.userId, session.organizationId, {
    action: 'ACTIVATE_MARGIN_CONFIG',
    entityType: 'IntegratorMarginConfig',
    entityId: created.id,
    after: {
      consumerAccountId,
      productId: product.id,
      marginPercent: marginPercent.toFixed(2),
      finalClientAmount: breakdown.finalClientAmount.toFixed(2),
      status: 'ATIVO',
    },
  });
}
