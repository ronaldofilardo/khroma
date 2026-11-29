import { ValidationError } from '@/server/errors';
import { getShareValidationError } from '@/modules/catalog/domain/catalog-participation-rules';

type ShareInput = {
  readonly sharePercent?: number;
  readonly shareAmount?: number;
};

/** Exige que a criação de participação declare a parcela em R$ ou em %. */
export function assertShareDeclared(input: ShareInput): void {
  if (input.sharePercent === undefined && input.shareAmount === undefined) {
    throw new ValidationError('Informe a parcela da receita em R$ ou em %.', {
      shareAmount: ['Informe a parcela em R$.'],
    });
  }
}

/** Valida o intervalo permitido do percentual quando ele é informado. */
export function assertSharePercentValid(sharePercent: number | undefined): void {
  if (sharePercent === undefined) return;
  const shareError = getShareValidationError(sharePercent);
  if (shareError !== null) {
    throw new ValidationError(shareError, { sharePercent: [shareError] });
  }
}

/** Deriva o percentual efetivo a partir do valor em R$ e do preço vigente. */
export function resolveEffectiveSharePercent(input: ShareInput, priceAmount: number): number {
  if (input.shareAmount === undefined) return input.sharePercent ?? 0;
  if (priceAmount > 0) {
    return Math.min(100, Math.round((input.shareAmount / priceAmount) * 10000) / 100);
  }
  return input.sharePercent ?? 0;
}
