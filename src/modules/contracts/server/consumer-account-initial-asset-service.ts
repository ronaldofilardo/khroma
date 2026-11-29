import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';

type InitialConsumerProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly active: boolean;
  readonly deletedAt: Date | null;
  readonly licensePrices: readonly {
    readonly validFrom: Date;
    readonly validTo: Date | null;
    readonly amount: { toString(): string };
  }[];
};

function assertInitialConsumerProduct(
  product: InitialConsumerProduct | null,
): asserts product is InitialConsumerProduct {
  if (!product || !product.active || product.deletedAt !== null) {
    throw new ValidationError('O produto não está aprovado e ativo no catálogo.');
  }
  if (product.code === CRM_APP_SERVICE_CODE) {
    throw new ValidationError('A licença básica do CRM é gerenciada automaticamente.');
  }
}

function assertInitialProductHasPrice(
  product: InitialConsumerProduct,
  enabled: boolean,
  now: Date,
): void {
  if (enabled && findCurrentLicensePrice(product.licensePrices, now) === null) {
    throw new ValidationError(
      `O equipamento "${product.name}" não possui preço de licença vigente e não pode ser habilitado.`,
    );
  }
}

export async function createInitialConsumerAsset(
  tx: TenantTransaction,
  session: Session,
  accountId: string,
  input: {
    readonly productId?: string;
    readonly serialNumber?: string;
    readonly productDescription?: string;
    readonly initialAssetStatus?: 'LIGADO' | 'DESLIGADO';
  },
) {
  if (!input.productId) return null;

  const product = await tx.product.findUnique({
    where: { id: input.productId },
    select: {
      id: true,
      code: true,
      name: true,
      isHardware: true,
      active: true,
      deletedAt: true,
      licensePrices: { orderBy: { validFrom: 'desc' } },
    },
  });
  assertInitialConsumerProduct(product);

  const trimmedSn = input.serialNumber?.trim() || null;
  await assertHardwareSerialAvailable(tx, product, trimmedSn, session.organizationId);

  const isLigado = input.initialAssetStatus === 'LIGADO';
  assertInitialProductHasPrice(product, isLigado, new Date());

  if (trimmedSn && tx.equipmentInventory) {
    await tx.equipmentInventory.updateMany({
      where: { serialNumber: trimmedSn, assignedOrgId: session.organizationId },
      data: { currentConsumerAccountId: accountId, status: 'INSTALADO', installedAt: new Date() },
    });
  }

  return tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId: accountId,
      productId: product.id,
      description: input.productDescription?.trim() || `${product.code} — ${product.name}`,
      serialNumber: trimmedSn,
      status: isLigado ? 'LIGADO' : 'DESLIGADO',
      enabledAt: isLigado ? new Date() : null,
    },
  });
}
