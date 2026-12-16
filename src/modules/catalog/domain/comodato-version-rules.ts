/**
 * Regras puras de versionamento dos valores de comodato (24, 36 e 48 meses).
 * Domínio puro (R-05): zero dependências de React, Next.js ou Prisma.
 */

export type ComodatoPriceRowInput = {
  readonly productId: string;
  readonly price24: number | null;
  readonly price36: number | null;
  readonly price48: number | null;
};

function valuesDiffer(left: number | null, right: number | null): boolean {
  if (left === null && right === null) return false;
  if (left === null || right === null) return true;
  return Math.abs(left - right) > 0.005;
}

export function rowHasComodatoChanges(
  current: ComodatoPriceRowInput | undefined,
  next: ComodatoPriceRowInput,
): boolean {
  if (!current) {
    return next.price24 !== null || next.price36 !== null || next.price48 !== null;
  }
  return (
    valuesDiffer(current.price24, next.price24) ||
    valuesDiffer(current.price36, next.price36) ||
    valuesDiffer(current.price48, next.price48)
  );
}

export function hasComodatoPriceChanges(
  currentByProduct: ReadonlyMap<string, ComodatoPriceRowInput>,
  nextEntries: readonly ComodatoPriceRowInput[],
): boolean {
  return nextEntries.some((entry) =>
    rowHasComodatoChanges(currentByProduct.get(entry.productId), entry),
  );
}

export function validateComodatoEffectiveDate(
  effectiveFrom: Date,
  currentVersion: { readonly effectiveFrom: Date } | null,
): string | null {
  if (Number.isNaN(effectiveFrom.getTime())) {
    return 'Data de vigência inválida.';
  }
  if (currentVersion !== null && effectiveFrom <= currentVersion.effectiveFrom) {
    return 'A nova vigência deve ser posterior à vigência atual.';
  }
  return null;
}
