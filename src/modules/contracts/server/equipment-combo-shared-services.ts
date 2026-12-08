import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { isCrmManagedServiceCode } from '../domain/consumer-crm';

export async function createComboSharedServices(
  tx: TenantTransaction,
  session: Session,
  input: {
    readonly consumerAccountId: string;
    readonly comboId: string;
    readonly comboName: string;
    readonly hardwareProductIds: readonly string[];
    readonly serviceIds: readonly string[];
    readonly now: Date;
  },
) {
  const services = [];
  for (const serviceId of input.serviceIds) {
    const service = await tx.product.findFirst({
      where: { id: serviceId, active: true, deletedAt: null, isHardware: false },
      select: { id: true, code: true, name: true, licensePrices: true },
    });
    if (service === null || isCrmManagedServiceCode(service.code)) {
      throw new NotFoundError('Serviço homologado não encontrado.');
    }
    if (findCurrentLicensePrice(service.licensePrices, input.now) === null) {
      throw new ValidationError('Serviço compartilhado sem preço de licença vigente.', {
        serviceIds: ['Selecione apenas serviços com preço vigente.'],
      });
    }
    if (input.hardwareProductIds.length > 0 && tx.productServiceLink) {
      const link = await tx.productServiceLink.findFirst({
        where: { hardwareId: { in: [...input.hardwareProductIds] }, serviceId: service.id },
        select: { id: true },
      });
      if (link === null) {
        throw new ValidationError(
          `O serviço "${service.name}" não é compatível com nenhum hardware desta personalização.`,
          { serviceIds: ['Serviço incompatível com os hardwares selecionados.'] },
        );
      }
    }

    const description = `Serviço ${service.name} (${input.comboName})`.slice(0, 200);
    const serviceItem = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: input.consumerAccountId,
        productId: service.id,
        equipmentComboId: input.comboId,
        description,
        status: 'DESLIGADO',
        enabledAt: null,
        disabledAt: input.now,
      },
    });
    services.push({
      id: serviceItem.id,
      productId: service.id,
      productCode: service.code,
      status: 'DESLIGADO' as const,
    });
  }
  return services;
}
