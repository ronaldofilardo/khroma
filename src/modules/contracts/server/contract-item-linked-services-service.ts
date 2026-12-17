import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { NotFoundError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { assertServicesHaveCurrentPrice } from './contract-service-price-guard';

/** Cria os serviços ligados como filhos do ativo recém-criado (sempre DESLIGADOS). */
export async function createLinkedServices(
  tx: TenantTransaction,
  session: Session,
  account: { readonly id: string },
  product: { readonly id: string; readonly name: string; readonly isHardware: boolean },
  asset: { readonly id: string },
  serialNumber: string | null,
  serviceIds: readonly string[] | undefined,
  now: Date,
  contractTermMonths = 24,
): Promise<void> {
  const requiredServiceIds = product.isHardware && typeof tx.productServiceLink?.findMany === 'function'
    ? (await tx.productServiceLink.findMany({
        where: { hardwareId: product.id, kind: 'OBRIGATORIO' },
        select: { serviceId: true },
      })).map((link) => link.serviceId)
    : [];
  const allServiceIds = [...new Set([...requiredServiceIds, ...(serviceIds ?? [])])];
  if (allServiceIds.length === 0) return;

  for (const serviceId of allServiceIds) {
    const service = await tx.product.findFirst({
      where: { id: serviceId, deletedAt: null, active: true, isHardware: false },
      select: {
        id: true,
        code: true,
        name: true,
        licensePrices: { orderBy: { validFrom: 'desc' }, select: { termMonths: true, amount: true, validFrom: true, validTo: true } },
      },
    });
    if (!service || service.code === CRM_APP_SERVICE_CODE) {
      throw new NotFoundError('Serviço homologado não encontrado.');
    }
    assertServicesHaveCurrentPrice([service], now, contractTermMonths);

    await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: account.id,
        productId: service.id,
        parentItemId: asset.id,
        description: `Serviço ${service.name} (vinculado a ${product.name} S/N: ${serialNumber ?? 'N/A'})`.slice(0, 200),
        status: 'DESLIGADO',
        activationStatus: 'DESATIVADO',
        enabledAt: null,
        disabledAt: now,
      },
    });
  }
}
