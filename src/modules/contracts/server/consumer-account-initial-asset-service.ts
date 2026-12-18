import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';
import { CRM_APP_SERVICE_CODE } from './consumer-crm-service';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import { isKhromaTrackedHardware, markInventoryInstalled } from './contract-inventory-sync';
import { createLinkedServices } from './contract-item-linked-services-service';
import { resolveOrPersistAccountTermMonths } from './account-term-persist';

type InitialConsumerProduct = {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly isHardware: boolean;
  readonly active: boolean;
  readonly deletedAt: Date | null;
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

/**
 * Vincula o ativo inicial da conta nascente. Invariante global: nasce sempre
 * DESLIGADO — a ligação acontece só pelo toggle, que dispara a solicitação
 * da 1ª licença (Etapa 1 do fluxo manual).
 */
export async function createInitialConsumerAsset(
  tx: TenantTransaction,
  session: Session,
  accountId: string,
  input: {
    readonly productId?: string;
    readonly serialNumber?: string;
    readonly productDescription?: string;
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
    },
  });
  assertInitialConsumerProduct(product);

  const trimmedSn = input.serialNumber?.trim() || null;
  await assertHardwareSerialAvailable(tx, product, trimmedSn, session.organizationId);

  const now = new Date();
  if (trimmedSn) {
    await markInventoryInstalled(tx, {
      serialNumber: trimmedSn,
      organizationId: session.organizationId,
      consumerAccountId: accountId,
      tracked: isKhromaTrackedHardware(product),
      now,
    });
  }

  const asset = await tx.contractItem.create({
    data: {
      organizationId: session.organizationId,
      consumerAccountId: accountId,
      productId: product.id,
      description: input.productDescription?.trim() || `${product.code} — ${product.name}`,
      serialNumber: trimmedSn,
      status: 'DESLIGADO',
      enabledAt: null,
      disabledAt: now,
    },
  });
  const contractTermMonths = await resolveOrPersistAccountTermMonths(tx, accountId);
  await createLinkedServices(
    tx,
    session,
    { id: accountId },
    { id: product.id, name: product.name, isHardware: product.isHardware },
    asset,
    trimmedSn,
    [],
    now,
    contractTermMonths,
  );
  return asset;
}
