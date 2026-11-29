import type { TenantTransaction } from '@/server/tenant-transaction';
import type { ParticipationActor } from '@/modules/catalog/catalog-field-schemas';
import type { CompanyProductLinkInput } from './company-product-link-input';

/** Repasses por ator (SPE, Gestor, Suporte) no produto criado pela empresa. */
export async function createActorRepasses(
  tx: TenantTransaction,
  productId: string,
  priceBase: number,
  validFrom: Date,
  input: CompanyProductLinkInput,
): Promise<void> {
  const repasses: readonly { actor: ParticipationActor; role: string; amount?: number }[] = [
    { actor: 'SPE', role: 'SPE responsável', amount: input.speShareAmount },
    { actor: 'GESTOR', role: 'Gestor de carteira', amount: input.gestorRepassAmount },
    { actor: 'SUPORTE', role: 'Operadora Suporte', amount: input.suporteRepassAmount },
  ];

  for (const repasse of repasses) {
    if (repasse.amount === undefined || repasse.amount <= 0) continue;

    const effectivePercent =
      priceBase > 0 ? Math.min(100, Math.round((repasse.amount / priceBase) * 10000) / 100) : 0;
    await tx.productParticipation.create({
      data: {
        productId,
        actor: repasse.actor,
        role: repasse.role,
        shareAmount: repasse.amount,
        sharePercent: effectivePercent,
        status: 'APROVADA',
        validFrom,
      },
    });
  }
}
