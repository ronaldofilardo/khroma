import type { TenantTransaction } from '@/server/tenant-transaction';
import { CHARGE_SELECT, REQUEST_SELECT } from './integrator-panel-selects';

type OptionalReadsInput = {
  readonly organizationId: string;
  readonly accountId: string;
  readonly canReadBilling: boolean;
  readonly canReadEquipment: boolean;
  readonly canReadMargin: boolean;
};

/**
 * Leituras opcionais do detalhe de conta, condicionadas estritamente às
 * permissões RBAC do papel antes de consultar o banco (R-09 / zero vazamento).
 */
export async function loadAccountDetailOptionalReads(
  tx: TenantTransaction,
  input: OptionalReadsInput,
) {
  const [charges, openRequests, activeMargins, marginDefault] = await Promise.all([
    input.canReadBilling
      ? tx.charge.findMany({
          where: {
            organizationId: input.organizationId,
            consumerAccountId: input.accountId,
            channel: { not: 'INTEGRADOR_ASAAS' },
            deletedAt: null,
          },
          orderBy: { createdAt: 'asc' },
          select: CHARGE_SELECT,
        })
      : Promise.resolve([]),
    input.canReadEquipment
      ? tx.equipmentRequest.findMany({
          where: {
            requesterOrgId: input.organizationId,
            consumerAccountId: input.accountId,
            status: { in: ['PENDENTE', 'ENCAMINHADO_SUPORTE'] },
          },
          orderBy: { createdAt: 'asc' },
          select: REQUEST_SELECT,
        })
      : Promise.resolve([]),
    input.canReadMargin
      ? tx.integratorMarginConfig.findMany({
          where: {
            organizationId: input.organizationId,
            consumerAccountId: input.accountId,
            status: 'ATIVO',
            deletedAt: null,
          },
          select: { productId: true, marginPercent: true, marginAmount: true, finalClientAmount: true },
        })
      : Promise.resolve([]),
    input.canReadMargin && tx.integratorAccountMarginDefault
      ? tx.integratorAccountMarginDefault.findUnique({
          where: { consumerAccountId: input.accountId },
          select: { marginPercent: true, includeProductsInMargin: true, lockedAt: true },
        })
      : Promise.resolve(null),
  ]);

  return { charges, openRequests, activeMargins, marginDefault };
}
