import { Decimal } from '@prisma/client/runtime/library';
import { z } from 'zod';
import { ValidationError } from '@/server/errors';
import { findCurrentLicensePrice } from '@/modules/catalog/domain/catalog-vigency-rules';
import { getDueDayValidationError } from '@/modules/contracts/domain/contracts-rules';

export const PRODUCT_TERMS_SELECT = {
  id: true, code: true, name: true, active: true, isHardware: true, equipmentPrice: true, comodatoMonths: true,
  licensePrices: { orderBy: { validFrom: 'desc' as const }, select: { termMonths: true, amount: true, validFrom: true, validTo: true } },
} as const;

export type ContractTermsProduct = {
  readonly id: string; readonly code: string; readonly name: string; readonly active: boolean;
  readonly isHardware: boolean; readonly equipmentPrice: Decimal | null; readonly comodatoMonths: number | null;
  readonly licensePrices: readonly { readonly termMonths?: number; readonly amount: Decimal; readonly validFrom: Date; readonly validTo: Date | null }[];
};

const updateCommercialTermsSchema = z.object({
  consumerAccountId: z.string().uuid('Conta de consumidor inválida.'),
  dueDay: z.number().int('Dia de vencimento deve ser inteiro.').min(1).max(31),
  contractTermMonths: z.union([z.literal(24), z.literal(36), z.literal(48)]),
  marginPercent: z.number().min(0, 'Margem mínima é 0%.').max(999.99, 'Margem máxima é 999,99%.'),
  includeProductsInMargin: z.boolean(),
});

export type UpdateCommercialTermsInput = z.infer<typeof updateCommercialTermsSchema>;

/** Valida entrada de atualização das condições comerciais. */
export function parseUpdateCommercialTermsInput(rawInput: unknown): UpdateCommercialTermsInput {
  const parsed = updateCommercialTermsSchema.safeParse(rawInput);
  if (!parsed.success) throw new ValidationError('Condições comerciais inválidas.', parsed.error.flatten().fieldErrors);
  const dueDayError = getDueDayValidationError(parsed.data.dueDay);
  if (dueDayError) throw new ValidationError(dueDayError, { dueDay: [dueDayError] });
  return parsed.data;
}

/** Coleta produtos ativos faturáveis únicos vinculados à conta (ignora hardware Não Khroma). */
export function collectUniqueAccountProducts(
  rows: readonly { readonly isThirdPartyHardware: boolean; readonly product: ContractTermsProduct | null }[],
): ContractTermsProduct[] {
  const map = new Map<string, ContractTermsProduct>();
  for (const row of rows) {
    if (!row.isThirdPartyHardware && row.product && row.product.active) map.set(row.product.id, row.product);
  }
  return Array.from(map.values());
}

/** Garante que todos os produtos da conta possuem preço vigente no prazo escolhido. */
export function assertProductsSupportTerm(products: readonly ContractTermsProduct[], termMonths: number, now: Date): void {
  const missing = products
    .filter((prod) => findCurrentLicensePrice(prod.licensePrices, now, termMonths) === null && !(prod.isHardware && prod.equipmentPrice))
    .map((prod) => prod.name);
  if (missing.length > 0) {
    throw new ValidationError(`Produtos sem preço vigente para o plano ${termMonths}x: ${missing.join(', ')}.`);
  }
}
