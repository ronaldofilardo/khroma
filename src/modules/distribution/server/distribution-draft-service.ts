import type { TenantTransaction } from '@/server/tenant-transaction';
import { getUsableParticipations } from '@/modules/catalog/domain/catalog-participation-rules';
import { closesWithBase, computeDistribution } from '@/modules/distribution/domain/distribution-rules';
import {
  buildRules,
  periodBounds,
  resolveCurrentLink,
  type CompanyLinkRow,
  type Draft,
  type ParticipationRow,
  type ProductRow,
  type ProductSeed,
} from './distribution-apuration-types';

export async function loadProductCatalog(tx: TenantTransaction, productIds: string[]) {
  const [products, participations, companyLinks] = await Promise.all([
    tx.product.findMany({
      where: { id: { in: productIds }, deletedAt: null },
      select: { id: true, code: true, name: true },
    }),
    tx.productParticipation.findMany({
      where: { productId: { in: productIds }, status: 'APROVADA' },
      select: {
        productId: true,
        actor: true,
        role: true,
        sharePercent: true,
        status: true,
        validFrom: true,
        validTo: true,
      },
    }),
    tx.productCompanyLink.findMany({
      where: { productId: { in: productIds } },
      select: {
        productId: true,
        companyId: true,
        validFrom: true,
        validTo: true,
        company: { select: { name: true } },
      },
    }),
  ]);
  return { products, participations, companyLinks };
}

/**
 * Monta os rascunhos de lote por produto. Tudo ou nada: qualquer problema de
 * cadastro entra em `failures` e a apuração do período inteiro é recusada.
 */
export function buildDrafts(input: {
  readonly period: string;
  readonly seeds: Map<string, ProductSeed>;
  readonly products: readonly ProductRow[];
  readonly participations: readonly ParticipationRow[];
  readonly companyLinks: readonly CompanyLinkRow[];
}): { drafts: Draft[]; failures: string[] } {
  const catalog = new Map(input.products.map((product) => [product.id, product]));
  const companyNames = new Map(input.companyLinks.map((link) => [link.companyId, link.company.name]));
  const at = new Date(periodBounds(input.period).end.getTime() - 1);

  const drafts: Draft[] = [];
  const failures: string[] = [];

  for (const [productId, seed] of input.seeds) {
    const product = catalog.get(productId);
    if (product === undefined) {
      failures.push(`Produto ${productId}: vínculo inexistente no catálogo.`);
      continue;
    }
    seed.code = product.code;
    seed.name = product.name;

    const usable = getUsableParticipations(
      input.participations.filter((rule) => rule.productId === productId),
      at,
    );
    const currentLink = resolveCurrentLink(input.companyLinks, productId, at);
    if (usable.some((rule) => rule.actor === 'SPE') && currentLink === undefined) {
      failures.push(`${product.code} — participação de SPE sem empresa vinculada ao produto na data do período.`);
      continue;
    }

    seed.rules = buildRules(usable, currentLink, companyNames);

    const computed = computeDistribution({
      period: input.period,
      rules: seed.rules,
      contributions: seed.contributions,
    });
    if ('reason' in computed) {
      failures.push(`${product.code} — ${computed.reason}`);
      continue;
    }
    if (!closesWithBase(computed)) {
      failures.push(`${product.code} — a soma das linhas não fecha com a base apurada.`);
      continue;
    }
    drafts.push({ seed, computed });
  }

  return { drafts, failures };
}
