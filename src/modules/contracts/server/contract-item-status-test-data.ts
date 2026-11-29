import { ACCOUNT_ID, ASSET_ID, PRODUCT_ID } from './contracts-service-test-data';

/** Fixtures do toggle de licença (Etapa 1 do fluxo manual da 1ª licença). */

export const FROZEN_NOW = new Date('2026-11-22T12:00:00.000Z');

const LICENSE_PRICES = [
  { validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 100 },
];

export const desligadoAsset = {
  id: ASSET_ID,
  consumerAccountId: ACCOUNT_ID,
  status: 'DESLIGADO',
  activationStatus: 'DESATIVADO',
  parentItemId: null,
  replacedByItemId: null,
  product: {
    id: PRODUCT_ID,
    code: 'SOFT-1',
    name: 'Software Alpha',
    active: true,
    licensePrices: LICENSE_PRICES,
  },
};

export function faturableAccount() {
  return {
    id: ACCOUNT_ID,
    dueDay: 25,
    items: [
      {
        id: desligadoAsset.id,
        productId: PRODUCT_ID,
        description: 'Escritório — Software Alpha',
        status: 'LIGADO' as const,
        product: { code: 'SOFT-1', active: true, licensePrices: LICENSE_PRICES },
      },
    ],
  };
}
