import type { TenantTransaction } from '@/server/tenant-transaction';
import type { Session } from '@/server/session';
import { isCrmManagedServiceCode } from '../domain/consumer-crm';

type RmaPreloadedLinks = {
  readonly allowedServiceIds: ReadonlySet<string> | null;
  readonly requiredServiceIds: ReadonlySet<string>;
};

type RmaMigrationInput = {
  readonly oldItemId: string;
  readonly newItemId: string;
  readonly newProductId: string | null;
  readonly consumerAccountId: string;
  readonly kitId: string;
  readonly now: Date;
  readonly preloadedLinks?: RmaPreloadedLinks;
};

async function resolveRmaMigrationLinks(
  tx: TenantTransaction,
  input: RmaMigrationInput,
): Promise<RmaPreloadedLinks> {
  if (input.preloadedLinks) return input.preloadedLinks;
  if (input.newProductId === null || !tx.productServiceLink) {
    return { allowedServiceIds: null, requiredServiceIds: new Set() };
  }
  const links =
    (await tx.productServiceLink.findMany({
      where: { hardwareId: input.newProductId },
      select: { serviceId: true, kind: true },
    })) ?? [];
  return {
    allowedServiceIds: new Set(links.map((link) => link.serviceId)),
    requiredServiceIds: new Set(
      links.filter((link) => link.kind === 'OBRIGATORIO').map((link) => link.serviceId),
    ),
  };
}

/**
 * Migra automaticamente para o equipamento substituto todos os serviços filhos
 * ativos do item antigo compatíveis com o modelo novo (RMA em kit).
 */
export async function migrateRmaChildServices(
  tx: TenantTransaction,
  session: Session,
  input: RmaMigrationInput,
) {
  const oldChildren =
    (await tx.contractItem.findMany({
      where: { parentItemId: input.oldItemId, deletedAt: null },
      select: {
        id: true,
        product: {
          select: { id: true, code: true, name: true, active: true, deletedAt: true, isHardware: true },
        },
      },
    })) ?? [];
  if (oldChildren.length === 0) return [];

  const { allowedServiceIds, requiredServiceIds } = await resolveRmaMigrationLinks(tx, input);

  const migrated = [];
  for (const child of oldChildren) {
    const srv = child.product;
    if (!srv || srv.deletedAt !== null || !srv.active || srv.isHardware || isCrmManagedServiceCode(srv.code)) {
      continue;
    }
    if (requiredServiceIds.has(srv.id)) continue;
    if (allowedServiceIds !== null && !allowedServiceIds.has(srv.id)) {
      continue;
    }

    const created = await tx.contractItem.create({
      data: {
        organizationId: session.organizationId,
        consumerAccountId: input.consumerAccountId,
        productId: srv.id,
        equipmentKitId: input.kitId,
        parentItemId: input.newItemId,
        description: srv.name.slice(0, 200),
        status: 'DESLIGADO',
        activationStatus: 'DESATIVADO',
        disabledAt: input.now,
      },
    });
    migrated.push({ id: created.id, productId: srv.id, productCode: srv.code });
  }
  return migrated;
}
