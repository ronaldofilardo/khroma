import type { Prisma } from '@prisma/client';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { computeSnapshotSha256 } from '@/modules/compliance/domain/acceptance-proof-rules';

const SNAPSHOT_DOCUMENT_TYPES: ReadonlySet<string> = new Set([
  'CONTRATO_GESTOR',
  'CONTRATO_INTEGRADOR',
]);

export interface CommercialSnapshotResult {
  readonly commercialSnapshot: Prisma.InputJsonValue;
  readonly snapshotSha256: string;
}

/**
 * Congela os parâmetros comerciais da organização no instante do aceite de
 * CONTRATO_GESTOR ou CONTRATO_INTEGRADOR. Para outros tipos retorna null.
 */
export async function buildCommercialSnapshotForVersions(
  tx: TenantTransaction,
  organizationId: string,
  versionTypes: readonly string[],
): Promise<CommercialSnapshotResult | null> {
  if (!versionTypes.some((docType) => SNAPSHOT_DOCUMENT_TYPES.has(docType))) {
    return null;
  }

  const organization = await tx.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      commissionPercent: true,
      paymentFlow: true,
      usesAsaas: true,
      isDistributor: true,
      settlementDay: true,
      managerId: true,
    },
  });

  if (!organization) return null;

  const snapshotPayload: Record<string, unknown> = {
    organizationId: organization.id,
    organizationName: organization.name,
    commissionPercent: organization.commissionPercent.toString(),
    paymentFlow: organization.paymentFlow,
    usesAsaas: organization.usesAsaas,
    isDistributor: organization.isDistributor,
    settlementDay: organization.settlementDay,
    managerId: organization.managerId,
  };

  return {
    commercialSnapshot: snapshotPayload as Prisma.InputJsonValue,
    snapshotSha256: computeSnapshotSha256(snapshotPayload),
  };
}

export function isSnapshotDocumentType(docType: string): boolean {
  return SNAPSHOT_DOCUMENT_TYPES.has(docType);
}
