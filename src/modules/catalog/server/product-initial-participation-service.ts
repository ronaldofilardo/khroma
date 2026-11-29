import type { TenantTransaction } from '@/server/tenant-transaction';
import type { ParticipationActor } from '@/modules/catalog/catalog-field-schemas';

/** Grava a participação inicial do fornecedor no produto recém-criado. */
export async function attachInitialParticipation(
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

/** Grava os repasses por ator (SUPORTE/SPE/GESTOR) do produto recém-criado. */
export async function attachActorParticipations(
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
