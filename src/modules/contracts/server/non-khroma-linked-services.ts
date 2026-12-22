import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { APP_PERSONALIZATION_SERVICE_CODE } from '../domain/hardware-service-eligibility-rules';
import { assertServicesHaveCurrentPrice } from './contract-service-price-guard';

type LinkedServiceSummary = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
};

/** Valida e cria os múltiplos serviços Khroma acoplados ao equipamento Não Khroma. */
export async function createNonKhromaLinkedServices(
  tx: TenantTransaction,
  input: {
    readonly organizationId: string;
    readonly accountId: string;
    readonly parentAssetId: string;
    readonly equipmentName: string;
    readonly serialNumber: string | null;
    readonly serviceIds: readonly string[];
    readonly now: Date;
    readonly contractTermMonths?: number;
  },
): Promise<readonly LinkedServiceSummary[]> {
  const uniqueIds = Array.from(new Set(input.serviceIds));
  const services = await tx.product.findMany({
    where: {
      id: { in: uniqueIds },
      deletedAt: null,
      active: true,
      isHardware: false,
      code: { notIn: [CRM_APP_SERVICE_CODE, APP_PERSONALIZATION_SERVICE_CODE] },
    },
    select: {
      id: true,
      code: true,
      name: true,
      licensePrices: { orderBy: { validFrom: 'desc' }, select: { termMonths: true, amount: true, validFrom: true, validTo: true } },
    },
  });

  if (services.length !== uniqueIds.length) {
    throw new ValidationError(
      'Um ou mais serviços selecionados são inválidos ou estão inativos.',
      { serviceIds: ['Selecione apenas serviços ativos do catálogo Khroma.'] },
    );
  }
  assertServicesHaveCurrentPrice(services, input.now, input.contractTermMonths ?? 24);

  const serviceById = new Map(services.map((srv) => [srv.id, srv]));
  const serialLabel = input.serialNumber || 'N/A';

  for (const serviceId of uniqueIds) {
    const srv = serviceById.get(serviceId)!;
    await tx.contractItem.create({
      data: {
        organizationId: input.organizationId,
        consumerAccountId: input.accountId,
        productId: srv.id,
        parentItemId: input.parentAssetId,
        description: `Serviço ${srv.name} (vinculado a ${input.equipmentName} S/N: ${serialLabel})`.slice(0, 200),
        status: 'DESLIGADO',
        activationStatus: 'DESATIVADO',
        disabledAt: input.now,
      },
    });
  }

  return uniqueIds.map((serviceId) => serviceById.get(serviceId)!);
}
