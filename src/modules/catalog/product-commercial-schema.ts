import { moneySchema } from '@/modules/catalog/catalog-field-schemas';
import { ValidationError } from '@/server/errors';

export const equipmentPriceField = moneySchema.nullable().optional();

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
