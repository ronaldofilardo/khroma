import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError, ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { isCrmManagedServiceCode } from '../domain/consumer-crm';
import { isAppPersonalizationServiceCode } from '../domain/hardware-service-eligibility-rules';
import { resolveKitServiceProduct, type KitBatchContext, type PreloadedKitProduct } from './kit-batch-preload';

type SharedServicesInput = {
  readonly consumerAccountId: string;
  readonly kitId: string;
  readonly kitName: string;
  readonly hardwareProductIds: readonly string[];
  readonly serviceIds: readonly string[];
  readonly now: Date;
  readonly batchContext?: KitBatchContext | null;
};

type ValidatedSharedService = Pick<PreloadedKitProduct, 'id' | 'code' | 'name'>;

function rejectIncompatibleSharedService(serviceName: string): never {
  throw new ValidationError(
    `O serviço "${serviceName}" não é compatível com nenhum hardware deste kit.`,
    { serviceIds: ['Serviço incompatível com os hardwares selecionados.'] },
  );
}

async function assertSharedServiceCompatible(
  tx: TenantTransaction,
  hardwareProductIds: readonly string[],
  service: ValidatedSharedService,
  batchContext?: KitBatchContext | null,
): Promise<void> {
  if (hardwareProductIds.length === 0) {
    throw new ValidationError(
      'Serviços compartilhados exigem ao menos uma câmera no kit.',
      { serviceIds: ['Adicione uma câmera ao kit antes de incluir serviços compartilhados.'] },
    );
  }
  const allowedMap = batchContext?.allowedServicesByHardwareId;
  if (allowedMap && hardwareProductIds.every((hwId) => allowedMap.has(hwId))) {
    if (!hardwareProductIds.some((hwId) => allowedMap.get(hwId)?.has(service.id))) {
      rejectIncompatibleSharedService(service.name);
    }
    return;
  }
  if (!tx.productServiceLink) return;
  const link = await tx.productServiceLink.findFirst({
    where: { hardwareId: { in: [...hardwareProductIds] }, serviceId: service.id },
    select: { id: true },
  });
  if (link === null) rejectIncompatibleSharedService(service.name);
}

async function validateSharedServices(
  tx: TenantTransaction,
  input: SharedServicesInput,
): Promise<ValidatedSharedService[]> {
  const validated: ValidatedSharedService[] = [];
  for (const serviceId of input.serviceIds) {
    const service = await resolveKitServiceProduct(tx, serviceId, input.batchContext);
    if (service === null || service.isHardware || isCrmManagedServiceCode(service.code) || isAppPersonalizationServiceCode(service.code)) {
      throw new NotFoundError('Serviço homologado não encontrado.');
    }
    if (findCurrentLicensePrice(service.licensePrices, input.now, input.batchContext?.contractTermMonths ?? 24) === null) {
      throw new ValidationError('Serviço compartilhado sem preço de licença vigente.', {
        serviceIds: ['Selecione apenas serviços com preço vigente.'],
      });
    }
    await assertSharedServiceCompatible(tx, input.hardwareProductIds, service, input.batchContext);
    validated.push({ id: service.id, code: service.code, name: service.name });
  }
  return validated;
}

async function persistSharedServices(tx: TenantTransaction, session: Session, input: SharedServicesInput, validated: readonly ValidatedSharedService[]) {
  const entries = validated.map((service) => ({
    service,
    row: {
      organizationId: session.organizationId, consumerAccountId: input.consumerAccountId,
      productId: service.id, equipmentKitId: input.kitId,
      description: `Serviço ${service.name} (${input.kitName})`.slice(0, 200),
      status: 'DESLIGADO' as const, activationStatus: 'DESATIVADO' as const, enabledAt: null, disabledAt: input.now,
    },
  }));
  if (entries.length > 1 && typeof tx.contractItem.createManyAndReturn === 'function') {
    const createdRows = await tx.contractItem.createManyAndReturn({ data: entries.map((entry) => entry.row), select: { id: true, productId: true } });
    const idByProductId = new Map(createdRows.map((row) => [row.productId, row.id]));
    return validated.map((service) => ({ id: idByProductId.get(service.id) ?? '', productId: service.id, productCode: service.code, status: 'DESLIGADO' as const }));
  }
  const services = [];
  for (const entry of entries) {
    const serviceItem = await tx.contractItem.create({ data: entry.row });
    services.push({ id: serviceItem.id, productId: entry.service.id, productCode: entry.service.code, status: 'DESLIGADO' as const });
  }
  return services;
}

export async function createKitSharedServices(tx: TenantTransaction, session: Session, input: SharedServicesInput) {
  if (input.serviceIds.length === 0) return [];
  const validated = await validateSharedServices(tx, input);
  return persistSharedServices(tx, session, input, validated);
}
