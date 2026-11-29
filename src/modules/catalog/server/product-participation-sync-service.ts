import type { TenantTransaction } from '@/server/tenant-transaction';
import type { ParticipationActor } from '@/modules/catalog/catalog-field-schemas';

/**
 * Sincroniza a participação vigente de um ator no produto: atualiza o percentual
 * e o valor quando muda, ou cria a regra aberta quando ainda não existe (Sprint B).
 */
export async function syncFullProductActorParticipation(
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
