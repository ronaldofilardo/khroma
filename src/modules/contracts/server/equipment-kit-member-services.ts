import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { isCrmManagedServiceCode } from '../domain/consumer-crm';
import type { CreatedKitEquipment } from '../kit-types';

type MemberServicesInput = {
  readonly consumerAccountId: string;
  readonly kitId: string;
  readonly equipment: CreatedKitEquipment;
  readonly serviceIds: readonly string[];
  readonly now: Date;
};

/**
 * Cria os serviços individuais acoplados a um equipamento específico do kit
 * (`parentItemId = equipment.id`, `equipmentKitId = kitId`), preservando
 * descrição limpa (`service.name`) para agrupamento correto no boleto.
 */
export async function createKitEquipmentServices(
  tx: TenantTransaction,
  session: Session,
  input: MemberServicesInput,
) {
  if (input.serviceIds.length === 0) return [];

  let allowedServiceIds: Set<string> | null = null;
  if (input.equipment.productId !== null && tx.productServiceLink) {
    const links = await tx.productServiceLink.findMany({
      where: { hardwareId: input.equipment.productId },
      select: { serviceId: true },
    });
    allowedServiceIds = new Set(links.map((link) => link.serviceId));
  }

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
      throw new ValidationError('Serviço sem preço de licença vigente.', {
        serviceIds: ['Selecione apenas serviços com preço vigente.'],
      });
    }
    if (allowedServiceIds !== null && !allowedServiceIds.has(service.id)) {
      throw new ValidationError(
        `O serviço "${service.name}" não é compatível com este modelo de equipamento.`,
        { serviceIds: ['Serviço incompatível com o equipamento selecionado.'] },
      );
    }

    const created = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: input.consumerAccountId,
        productId: service.id,
        equipmentKitId: input.kitId,
        parentItemId: input.equipment.id,
        description: service.name.slice(0, 200),
        status: 'DESLIGADO',
        activationStatus: 'DESATIVADO',
        enabledAt: null,
        disabledAt: input.now,
      },
    });
    services.push({
      id: created.id,
      productId: service.id,
      productCode: service.code,
      parentItemId: input.equipment.id,
      status: 'DESLIGADO' as const,
    });
  }
  return services;
}
