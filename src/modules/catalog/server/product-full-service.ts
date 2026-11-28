import { executeTenantTransaction, type TenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import {
  createFullProductInputSchema,
  updateFullProductInputSchema,
  type ParticipationActor,
} from '@/modules/catalog/types';

// ---------------------------------------------------------------------------
// Produtos compostos (produto + preço + vínculo + repasses)
// ---------------------------------------------------------------------------

/**
 * Criação e edição completas do produto (Sprint B, §6.1).
 * Sincroniza preço, vínculo empresa e repasses por ator em uma transação.
 */

async function syncProductHardwareServices(
  tx: TenantTransaction,
  hardwareId: string,
  baseServiceId?: string | null,
  associatedServiceIds?: readonly string[],
) {
  await tx.productServiceLink.deleteMany({
    where: { hardwareId },
  });
  const data: { hardwareId: string; serviceId: string; kind: 'OBRIGATORIO' | 'OPCIONAL' }[] = [];
  if (baseServiceId) {
    data.push({ hardwareId, serviceId: baseServiceId, kind: 'OBRIGATORIO' });
  }
  if (associatedServiceIds && associatedServiceIds.length > 0) {
    for (const serviceId of associatedServiceIds) {
      if (serviceId !== baseServiceId) {
        data.push({ hardwareId, serviceId, kind: 'OPCIONAL' });
      }
    }
  }
  if (data.length > 0) {
    await tx.productServiceLink.createMany({ data, skipDuplicates: true });
  }
}

async function syncFullProductPrice(
  tx: TenantTransaction,
  productId: string,
  newAmount?: number,
) {
  if (newAmount === undefined || newAmount <= 0) return;
  const currentPrice = await tx.licensePrice.findFirst({
    where: { productId, validTo: null },
    orderBy: { validFrom: 'desc' },
  });

  if (currentPrice !== null && Number(currentPrice.amount) === newAmount) {
    return;
  }

  const now = new Date();
  if (currentPrice !== null) {
    await tx.licensePrice.update({
      where: { id: currentPrice.id },
      data: { validTo: now },
    });
  }

  await tx.licensePrice.create({
    data: {
      productId,
      amount: newAmount,
      validFrom: now,
    },
  });
}

async function syncFullProductCompanyLink(
  tx: TenantTransaction,
  productId: string,
  targetCompanyId?: string | null,
  repassAmount?: number,
) {
  if (targetCompanyId === undefined) return;
  const currentLink = await tx.productCompanyLink.findFirst({
    where: { productId, validTo: null },
    orderBy: { validFrom: 'desc' },
  });

  const now = new Date();
  if (targetCompanyId === null) {
    if (currentLink !== null) {
      await tx.productCompanyLink.update({
        where: { id: currentLink.id },
        data: { validTo: now },
      });
    }
    return;
  }

  const targetRepass = repassAmount ?? 0;
  if (
    currentLink !== null &&
    currentLink.companyId === targetCompanyId &&
    Number(currentLink.repassAmount) === targetRepass
  ) {
    return;
  }

  if (currentLink !== null) {
    await tx.productCompanyLink.update({
      where: { id: currentLink.id },
      data: { validTo: now },
    });
  }

  await tx.productCompanyLink.create({
    data: {
      productId,
      companyId: targetCompanyId,
      repassAmount: targetRepass,
      validFrom: now,
    },
  });
}

async function syncFullProductActorParticipation(
  tx: TenantTransaction,
  productId: string,
  actor: ParticipationActor,
  defaultRole: string,
  shareAmount?: number,
  basePrice: number = 0,
) {
  if (shareAmount === undefined) return;
  const openRule = await tx.productParticipation.findFirst({
    where: { productId, role: defaultRole, validTo: null },
    orderBy: { validFrom: 'desc' },
  });

  const effectivePercent =
    basePrice > 0 ? Math.min(100, Math.round((shareAmount / basePrice) * 10000) / 100) : 0;

  if (openRule !== null) {
    await tx.productParticipation.update({
      where: { id: openRule.id },
      data: {
        shareAmount,
        sharePercent: effectivePercent,
        status: 'APROVADA',
      },
    });
    return;
  }

  if (shareAmount > 0) {
    await tx.productParticipation.create({
      data: {
        productId,
        actor,
        role: defaultRole,
        shareAmount,
        sharePercent: effectivePercent,
        status: 'APROVADA',
        validFrom: new Date(),
      },
    });
  }
}

export async function updateFullProduct(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = updateFullProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findUnique({
      where: { id: input.productId },
    });
    if (existing === null || existing.deletedAt !== null) {
      throw new NotFoundError('Produto não encontrado.');
    }

    const updated = await tx.product.update({
      where: { id: existing.id },
      data: {
        name: input.name,
        description: input.description !== undefined ? input.description : existing.description,
        isHardware: input.isHardware !== undefined ? input.isHardware : existing.isHardware,
        hasComodato: input.hasComodato !== undefined ? input.hasComodato : existing.hasComodato,
        comodatoMonths:
          input.comodatoMonths !== undefined ? input.comodatoMonths : existing.comodatoMonths,
        active: input.active !== undefined ? input.active : existing.active,
      },
    });

    await syncFullProductPrice(tx, updated.id, input.priceAmount);
    await syncFullProductCompanyLink(tx, updated.id, input.companyId, input.repassAmount);

    const priceBase = input.priceAmount ?? 0;
    const actorEntries: Array<{ actor: ParticipationActor; role: string; amount?: number }> = [
      { actor: 'SUPORTE', role: 'KHROMA', amount: input.khromaRepassAmount },
      { actor: 'SPE', role: 'XEQMATE', amount: input.xeqmateRepassAmount },
      { actor: 'SPE', role: 'SIERRA', amount: input.sierraRepassAmount },
      { actor: 'SPE', role: 'MKT', amount: input.mktRepassAmount },
      { actor: 'SPE', role: 'OMNI', amount: input.omniRepassAmount },
      { actor: 'GESTOR', role: 'GESTOR', amount: input.gestorRepassAmount },
    ];

    for (const actorItem of actorEntries) {
      if (actorItem.amount !== undefined) {
        await syncFullProductActorParticipation(
          tx,
          updated.id,
          actorItem.actor,
          actorItem.role,
          actorItem.amount,
          priceBase,
        );
      }
    }

    if (input.associatedServiceIds !== undefined || input.baseServiceId !== undefined) {
      await syncProductHardwareServices(
        tx,
        updated.id,
        input.baseServiceId,
        input.associatedServiceIds,
      );
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'UPDATE_FULL_PRODUCT',
      entityType: 'Product',
      entityId: updated.id,
      after: {
        name: updated.name,
        isHardware: updated.isHardware,
        hasComodato: updated.hasComodato,
        active: updated.active,
        priceAmount: input.priceAmount,
        companyId: input.companyId,
        repassAmount: input.repassAmount,
      },
    });

    return updated;
  });
}

async function attachInitialPrice(
  tx: TenantTransaction,
  productId: string,
  input: { priceAmount?: number; priceValidFrom?: Date },
) {
  if (input.priceAmount === undefined || input.priceAmount <= 0) return;
  await tx.licensePrice.create({
    data: {
      productId,
      amount: input.priceAmount,
      validFrom: input.priceValidFrom ?? new Date(),
    },
  });
}

async function attachInitialLink(
  tx: TenantTransaction,
  productId: string,
  input: { companyId?: string; repassAmount?: number; linkValidFrom?: Date },
) {
  if (input.companyId === undefined) return;
  await tx.productCompanyLink.create({
    data: {
      productId,
      companyId: input.companyId,
      repassAmount: input.repassAmount ?? 0,
      validFrom: input.linkValidFrom ?? new Date(),
    },
  });
}

async function attachInitialParticipation(
  tx: TenantTransaction,
  productId: string,
  input: {
    participationActor?: ParticipationActor;
    participationRole?: string;
    shareAmount?: number;
    priceAmount?: number;
    participationValidFrom?: Date;
  },
) {
  if (
    input.participationActor === undefined ||
    input.shareAmount === undefined ||
    input.shareAmount <= 0
  ) {
    return;
  }
  const priceAmount = input.priceAmount ?? 0;
  const effectivePercent =
    priceAmount > 0
      ? Math.min(100, Math.round((input.shareAmount / priceAmount) * 10000) / 100)
      : 0;

  await tx.productParticipation.create({
    data: {
      productId,
      actor: input.participationActor,
      role: input.participationRole ?? 'Fornecedor',
      sharePercent: effectivePercent,
      shareAmount: input.shareAmount,
      status: 'APROVADA',
      validFrom: input.participationValidFrom ?? new Date(),
    },
  });
}

async function attachActorParticipations(
  tx: TenantTransaction,
  productId: string,
  input: {
    khromaRepassAmount?: number;
    xeqmateRepassAmount?: number;
    sierraRepassAmount?: number;
    mktRepassAmount?: number;
    omniRepassAmount?: number;
    gestorRepassAmount?: number;
    priceAmount?: number;
    participationValidFrom?: Date;
  },
) {
  const actorMap: Array<{ actor: ParticipationActor; role: string; amount?: number }> = [
    { actor: 'SUPORTE', role: 'KHROMA', amount: input.khromaRepassAmount },
    { actor: 'SPE', role: 'XEQMATE', amount: input.xeqmateRepassAmount },
    { actor: 'SPE', role: 'SIERRA', amount: input.sierraRepassAmount },
    { actor: 'SPE', role: 'MKT', amount: input.mktRepassAmount },
    { actor: 'SPE', role: 'OMNI', amount: input.omniRepassAmount },
    { actor: 'GESTOR', role: 'GESTOR', amount: input.gestorRepassAmount },
  ];

  const now = input.participationValidFrom ?? new Date();
  const basePrice = input.priceAmount ?? 0;

  for (const entry of actorMap) {
    if (entry.amount !== undefined && entry.amount > 0) {
      const sharePercent =
        basePrice > 0 ? Math.min(100, Math.round((entry.amount / basePrice) * 10000) / 100) : 0;

      await tx.productParticipation.create({
        data: {
          productId,
          actor: entry.actor,
          role: entry.role,
          shareAmount: entry.amount,
          sharePercent,
          status: 'APROVADA',
          validFrom: now,
        },
      });
    }
  }
}

export async function createFullProduct(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'config:product:manage');

  const parsed = createFullProductInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para produto.', parsed.error.flatten().fieldErrors);
  }
  const input = parsed.data;

  return executeTenantTransaction(session, 'config:product:manage', async (tx) => {
    const existing = await tx.product.findUnique({
      where: { code: input.code.toUpperCase() },
      select: { id: true },
    });
    if (existing !== null) {
      throw new ConflictError('Código de produto já cadastrado.');
    }

    const product = await tx.product.create({
      data: {
        code: input.code.toUpperCase(),
        name: input.name,
        description: input.description ?? null,
        isHardware: input.isHardware ?? false,
        hasComodato: input.hasComodato ?? false,
        comodatoMonths: input.comodatoMonths ?? null,
      },
    });

    await attachInitialPrice(tx, product.id, input);
    await attachInitialLink(tx, product.id, input);
    await attachInitialParticipation(tx, product.id, input);
    await attachActorParticipations(tx, product.id, input);

    if (
      input.isHardware &&
      (input.baseServiceId || (input.associatedServiceIds && input.associatedServiceIds.length > 0))
    ) {
      await syncProductHardwareServices(
        tx,
        product.id,
        input.baseServiceId,
        input.associatedServiceIds,
      );
    }

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CREATE_FULL_PRODUCT',
      entityType: 'Product',
      entityId: product.id,
      after: {
        code: product.code,
        name: product.name,
        isHardware: product.isHardware,
        hasComodato: product.hasComodato,
        comodatoMonths: product.comodatoMonths,
      },
    });

    return product;
  });
}
