import type { TenantTransaction } from '@/server/tenant-transaction';
import { ValidationError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';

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
  },
): Promise<readonly LinkedServiceSummary[]> {
  const uniqueIds = Array.from(new Set(input.serviceIds));
  const services = await tx.product.findMany({
    where: {
      id: { in: uniqueIds },
      deletedAt: null,
      active: true,
      isHardware: false,
      code: { not: CRM_APP_SERVICE_CODE },
    },
    select: { id: true, code: true, name: true },
  });

  if (services.length !== uniqueIds.length) {
    throw new ValidationError(
      'Um ou mais serviços selecionados são inválidos ou estão inativos.',
      { serviceIds: ['Selecione apenas serviços ativos do catálogo Khroma.'] },
    );
  }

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
