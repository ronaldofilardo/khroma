import { describe, expect, it } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { resolveProductsForContractTerm } from './resolve-term-products';

describe('resolveProductsForContractTerm', () => {
  it('projeta currentPrice de hardwares e serviços associados para o prazo escolhido', () => {
    const products: ProductOptionDto[] = [
      {
        id: 'hw-cam',
        code: 'KME-0205',
        name: 'Camera IP 2MP',
        isHardware: true,
        hasComodato: true,
        currentPrice: 27,
        pricesByTerm: { 24: 27, 36: 24.66, 48: 22.52 },
        associatedServices: [
          {
            id: 'srv-lpr',
            code: 'KMS-0106',
            name: 'LPR',
            currentPrice: 159,
            pricesByTerm: { 24: 159, 36: 145.21, 48: 132.61 },
          },
        ],
      },
    ];

    const projected = resolveProductsForContractTerm(products, 48);

    expect(projected[0]?.currentPrice).toBe(22.52);
    expect(projected[0]?.associatedServices[0]?.currentPrice).toBe(132.61);
  });
});
