import { z } from 'zod';
import { moneySchema } from '@/modules/catalog/catalog-field-schemas';
import { ValidationError } from '@/server/errors';

export const equipmentPriceField = moneySchema.nullable().optional();

export const termPriceFields = {
  priceAmount36: moneySchema.optional(),
  priceAmount48: moneySchema.optional(),
};

export const contractTermMonthsSchema = z.preprocess(
  (raw) => (raw === '' || raw === null || raw === undefined ? undefined : Number(raw)),
  z.union([z.literal(24), z.literal(36), z.literal(48)], {
    message: 'Prazo de comodato inválido: escolha 24, 36 ou 48 meses.',
  }).optional(),
);

export function assertHardwareComodatoPricing(input: {
  readonly isHardware?: boolean;
  readonly equipmentPrice?: number | null;
  readonly comodatoMonths?: number | null;
}): void {
  if (!input.isHardware || input.equipmentPrice === undefined || input.equipmentPrice === null) {
    return;
  }
  if (input.equipmentPrice <= 0) {
    throw new ValidationError('Dados inválidos para produto.', {
      equipmentPrice: ['Preço cheio do equipamento deve ser maior que zero.'],
    });
  }
  if (!input.comodatoMonths || input.comodatoMonths < 1) {
    throw new ValidationError('Dados inválidos para produto.', {
      comodatoMonths: ['Informe o nº de parcelas (meses de comodato) para o equipamento.'],
    });
  }
}
