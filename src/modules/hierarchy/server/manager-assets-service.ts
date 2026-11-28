import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';

export type IntegratorAssetDto = {
  readonly id: string;
  readonly description: string;
  readonly serialNumber: string | null;
  readonly status: 'LIGADO' | 'DESLIGADO';
  readonly enabledAt: string | null;
  readonly disabledAt: string | null;
  readonly isHardware: boolean;
  readonly productCode: string;
  readonly productName: string;
  readonly consumerAccountId: string;
  readonly consumerAccountName: string;
  readonly consumerAccountKind: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly accuracyMeters: number | null;
  readonly installedAt: string | null;
  readonly addressSnapshot: string | null;
  readonly childServices: readonly {
    readonly id: string;
    readonly description: string;
    readonly status: 'LIGADO' | 'DESLIGADO';
    readonly productCode: string;
    readonly productName: string;
    readonly enabledAt: string | null;
    readonly disabledAt: string | null;
  }[];
};

export type IntegratorAssetsSummaryDto = {
  readonly integratorId: string;
  readonly integratorName: string;
  readonly managerId: string | null;
  readonly managerName: string | null;
  readonly totalHardwares: number;
  readonly totalServices: number;
  readonly activeHardwares: number;
  readonly activeServices: number;
  readonly assets: readonly IntegratorAssetDto[];
};

export async function listIntegratorAssets(
  session: Session,
  integratorId: string,
): Promise<IntegratorAssetsSummaryDto> {
  assertAuthorized(session, 'organization:read');

  return executeTenantTransaction(session, 'organization:read', async (tx) => {
    const integrator = await tx.organization.findUnique({
      where: { id: integratorId, deletedAt: null },
      select: {
        id: true,
        name: true,
        managerId: true,
        manager: { select: { id: true, name: true } },
      },
    });

    if (!integrator) {
      throw new NotFoundError('Integrador não encontrado.');
    }

    if (session.role === 'GESTOR' && integrator.managerId !== session.organizationId) {
      throw new ForbiddenError('Você não tem permissão para visualizar ativos deste integrador.');
    }

    if (session.role === 'INTEGRADOR' && integrator.id !== session.organizationId) {
      throw new ForbiddenError('Acesso não autorizado aos ativos.');
    }

    const contractRecords = await tx.contractItem.findMany({
      where: {
        organizationId: integratorId,
        parentItemId: null,
        deletedAt: null,
      },
      include: {
        product: { select: { id: true, code: true, name: true, isHardware: true } },
        consumerAccount: { select: { id: true, name: true, kind: true } },
        childServices: {
          where: { deletedAt: null },
          include: {
            product: { select: { id: true, code: true, name: true } },
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });

    const assets: IntegratorAssetDto[] = contractRecords.map((contractRecord) => ({
      id: contractRecord.id,
      description: contractRecord.description,
      serialNumber: contractRecord.serialNumber,
      status: contractRecord.status,
      enabledAt: contractRecord.enabledAt ? contractRecord.enabledAt.toISOString() : null,
      disabledAt: contractRecord.disabledAt ? contractRecord.disabledAt.toISOString() : null,
      isHardware: contractRecord.product.isHardware,
      productCode: contractRecord.product.code,
      productName: contractRecord.product.name,
      consumerAccountId: contractRecord.consumerAccount.id,
      consumerAccountName: contractRecord.consumerAccount.name,
      consumerAccountKind: contractRecord.consumerAccount.kind,
      latitude: contractRecord.latitude ? Number(contractRecord.latitude) : null,
      longitude: contractRecord.longitude ? Number(contractRecord.longitude) : null,
      accuracyMeters: contractRecord.accuracyMeters,
      installedAt: contractRecord.installedAt ? contractRecord.installedAt.toISOString() : null,
      addressSnapshot: contractRecord.addressSnapshot,
      childServices: contractRecord.childServices.map((childRecord) => ({
        id: childRecord.id,
        description: childRecord.description,
        status: childRecord.status,
        productCode: childRecord.product.code,
        productName: childRecord.product.name,
        enabledAt: childRecord.enabledAt ? childRecord.enabledAt.toISOString() : null,
        disabledAt: childRecord.disabledAt ? childRecord.disabledAt.toISOString() : null,
      })),
    }));

    const totalHardwares = assets.filter((asset) => asset.isHardware).length;
    const activeHardwares = assets.filter(
      (asset) => asset.isHardware && asset.status === 'LIGADO',
    ).length;

    let totalServices = assets.filter((asset) => !asset.isHardware).length;
    let activeServices = assets.filter(
      (asset) => !asset.isHardware && asset.status === 'LIGADO',
    ).length;

    for (const asset of assets) {
      totalServices += asset.childServices.length;
      activeServices += asset.childServices.filter(
        (serviceRecord) => serviceRecord.status === 'LIGADO',
      ).length;
    }

    return {
      integratorId: integrator.id,
      integratorName: integrator.name,
      managerId: integrator.managerId,
      managerName: integrator.manager?.name ?? null,
      totalHardwares,
      totalServices,
      activeHardwares,
      activeServices,
      assets,
    };
  });
}
