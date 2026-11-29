import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';
import {
  summarizeIntegratorAssets,
  type IntegratorAssetDto,
  type IntegratorAssetsSummaryDto,
} from './integrator-assets-dto';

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

    return {
      integratorId: integrator.id,
      integratorName: integrator.name,
      managerId: integrator.managerId,
      managerName: integrator.manager?.name ?? null,
      ...summarizeIntegratorAssets(assets),
      assets,
    };
  });
}
