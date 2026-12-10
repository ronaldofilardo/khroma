import { describe, expect, it } from 'vitest';
import { partitionBySplit } from './first-boleto-partition';
import type { FaturableAccount } from './faturable';

function account(): FaturableAccount {
  return {
    id: 'acc-1',
    dueDay: 20,
    items: [
      {
        id: 'hw-1',
        productId: 'prod-hw',
        description: 'Câmera IP',
        product: { code: 'KME-0205', active: true, isHardware: true, licensePrices: [] },
      },
      {
        id: 'sv-1',
        productId: 'prod-sv',
        description: 'Biometria facial',
        product: { code: 'KMS-0107', active: true, isHardware: false, licensePrices: [] },
      },
    ],
    prices: [27, 139],
    monthlyTotal: 166,
  };
}

describe('partitionBySplit', () => {
  it('exclui hardware e retorna somente grupo SERVICO com os serviços da conta', () => {
    const groups = partitionBySplit(account());

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ split: 'SERVICO', monthlyTotal: 139 });
    expect(groups[0]?.items).toHaveLength(1);
    expect(groups[0]?.items[0]?.id).toBe('sv-1');
  });

  it('retorna lista vazia quando a conta possui apenas hardware (cobrado via comodato)', () => {
    const onlyHardware: FaturableAccount = {
      id: 'acc-1',
      dueDay: 20,
      items: [
        {
          id: 'hw-1',
          productId: 'prod-hw',
          description: 'Câmera IP',
          product: { code: 'KME-0205', active: true, isHardware: true, licensePrices: [] },
        },
      ],
      prices: [27],
      monthlyTotal: 27,
    };

    expect(partitionBySplit(onlyHardware)).toEqual([]);
  });
});
