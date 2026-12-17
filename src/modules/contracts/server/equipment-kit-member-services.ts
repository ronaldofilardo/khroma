import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { isCrmManagedServiceCode } from '../domain/consumer-crm';
import type { CreatedKitEquipment } from '../kit-types';
import { resolveKitServiceProduct, type KitBatchContext, type PreloadedKitProduct } from './kit-batch-preload';
import { resolveAllowedHardwareServiceIds, resolveRequiredHardwareServiceIds } from './kit-hardware-service-links';

type MemberServicesInput = {
  readonly consumerAccountId: string;
  readonly kitId: string;
  readonly equipment: CreatedKitEquipment;
  readonly serviceIds: readonly string[];
  readonly now: Date;
  readonly batchContext?: KitBatchContext | null;
};

type ValidatedMemberService = Pick<PreloadedKitProduct, 'id' | 'code' | 'name'>;

async function validateMemberServices(
  tx: TenantTransaction,
  input: MemberServicesInput,
  allowedServiceIds: ReadonlySet<string> | null,
): Promise<ValidatedMemberService[]> {
  const validated: ValidatedMemberService[] = [];
  for (const serviceId of input.serviceIds) {
    const service = await resolveKitServiceProduct(tx, serviceId, input.batchContext);
    if (service === null || service.isHardware || isCrmManagedServiceCode(service.code)) {
      throw new NotFoundError('Serviço homologado não encontrado.');
    }
    if (findCurrentLicensePrice(service.licensePrices, input.now, input.batchContext?.contractTermMonths ?? 24) === null) {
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
    validated.push({ id: service.id, code: service.code, name: service.name });
  }
  return validated;
}

async function persistMemberServices(
  tx: TenantTransaction,
  session: Session,
  input: MemberServicesInput,
  validated: readonly ValidatedMemberService[],
) {
  const entries = validated.map((service) => ({
    service,
    row: {
      organizationId: session.organizationId, consumerAccountId: input.consumerAccountId,
      productId: service.id, equipmentKitId: input.kitId, parentItemId: input.equipment.id,
      description: service.name.slice(0, 200), status: 'DESLIGADO' as const, activationStatus: 'DESATIVADO' as const,
      enabledAt: null, disabledAt: input.now,
    },
  }));
  if (entries.length > 1 && typeof tx.contractItem.createManyAndReturn === 'function') {
    const createdRows = await tx.contractItem.createManyAndReturn({
      data: entries.map((entry) => entry.row), select: { id: true, productId: true },
    });
    const idByProductId = new Map(createdRows.map((row) => [row.productId, row.id]));
    return validated.map((service) => ({
      id: idByProductId.get(service.id) ?? '', productId: service.id,
      productCode: service.code, parentItemId: input.equipment.id, status: 'DESLIGADO' as const,
    }));
  }
  const services = [];
  for (const entry of entries) {
    const created = await tx.contractItem.create({ data: entry.row });
    services.push({
      id: created.id, productId: entry.service.id, productCode: entry.service.code,
      parentItemId: input.equipment.id, status: 'DESLIGADO' as const,
    });
  }
  return services;
}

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
  const requiredServiceIds = await resolveRequiredHardwareServiceIds(
    tx,
    input.equipment.productId,
    input.batchContext?.requiredServiceIdsByHardwareId,
    input.batchContext !== undefined && input.batchContext !== null,
  );
  const serviceIds = [...new Set([...requiredServiceIds, ...input.serviceIds])];
  if (serviceIds.length === 0) return [];
  const allowedServiceIds = await resolveAllowedHardwareServiceIds(
    tx,
    input.equipment.productId,
    input.batchContext?.allowedServicesByHardwareId,
    input.batchContext !== undefined && input.batchContext !== null,
  );
  const validated = await validateMemberServices(tx, { ...input, serviceIds }, allowedServiceIds);
  return persistMemberServices(tx, session, input, validated);
}
