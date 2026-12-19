import type { ParticipationDto, ProductDto } from '@/app/painel/configuracoes/dto';
import { parseDecimalStringToNumber } from './use-product-create-state';

export type ComodatoDraftRow = {
  readonly productId: string;
  readonly price24: string;
  readonly price36: string;
  readonly price48: string;
};

function formatInitialMoney(value: number | null | undefined): string {
  return value != null ? value.toFixed(2).replace('.', ',') : '';
}

export function buildInitialComodatoRows(
  products: readonly ProductDto[],
): Record<string, ComodatoDraftRow> {
  const map: Record<string, ComodatoDraftRow> = {};
  for (const prod of products) {
    map[prod.id] = {
      productId: prod.id,
      price24: formatInitialMoney(prod.pricesByTerm?.[24]),
      price36: formatInitialMoney(prod.pricesByTerm?.[36]),
      price48: formatInitialMoney(prod.pricesByTerm?.[48]),
    };
  }
  return map;
}

export function toNullableComodatoNumber(raw: string): number | null {
  if (!raw.trim()) return null;
  const parsed = parseDecimalStringToNumber(raw);
  return parsed > 0 ? parsed : null;
}

export function sumProductFixedRepasses(
  participations: readonly ParticipationDto[],
  productId: string,
): number {
  return participations
    .filter((rule) => rule.productId === productId && rule.usable && rule.actor === 'FORNECEDOR')
    .reduce((acc, rule) => acc + (rule.shareAmount > 0 ? rule.shareAmount : 0), 0);
}
