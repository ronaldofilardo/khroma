import type { TenantTransaction } from '@/server/tenant-transaction';
import { CRM_APP_SERVICE_CODE, CRM_BASE_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';

/** Verifica se a conta já possui solicitação de equipamento, cobrança ou licença faturável ligada. */
export async function hasAccountCommercialCommitment(
  tx: TenantTransaction,
  consumerAccountId: string,
): Promise<boolean> {
  const [requests, charges, comodatos, activeAssets] = await Promise.all([
    tx.equipmentRequest?.count
      ? tx.equipmentRequest.count({
          where: {
            consumerAccountId, deletedAt: null,
            OR: [{ status: { notIn: ['CANCELADO', 'RECUSADO'] } }, { fulfillments: { some: {} } }],
          },
        })
      : Promise.resolve(0),
    tx.charge?.count
      ? tx.charge.count({ where: { consumerAccountId, deletedAt: null, status: { notIn: ['CANCELADA', 'ESTORNADA'] } } })
      : Promise.resolve(0),
    tx.comodatoCharge?.count
      ? tx.comodatoCharge.count({ where: { consumerAccountId, deletedAt: null, status: { not: 'CANCELADA' } } })
      : Promise.resolve(0),
    tx.contractItem?.count
      ? tx.contractItem.count({
          where: {
            consumerAccountId, deletedAt: null, isThirdPartyHardware: false, productId: { not: null },
            product: { code: { notIn: [CRM_APP_SERVICE_CODE, CRM_BASE_SERVICE_CODE] } },
            OR: [{ status: 'LIGADO' }, { activationStatus: { not: 'DESATIVADO' } }],
          },
        })
      : Promise.resolve(0),
  ]);
  return requests + charges + comodatos + activeAssets > 0;
}
