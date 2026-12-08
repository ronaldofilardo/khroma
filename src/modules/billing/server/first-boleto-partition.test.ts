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
  it('não separa: um único grupo UNICO com todos os itens', () => {
    const groups = partitionBySplit(account(), false);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ split: 'UNICO', monthlyTotal: 166 });
    expect(groups[0]?.items).toHaveLength(2);
  });

  it('separa em EQUIPAMENTO e SERVICO com totais próprios', () => {
    const groups = partitionBySplit(account(), true);

    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ split: 'EQUIPAMENTO', monthlyTotal: 27 });
    expect(groups[1]).toMatchObject({ split: 'SERVICO', monthlyTotal: 139 });
  });

  it('omite grupo vazio quando não há itens daquela categoria', () => {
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

    const groups = partitionBySplit(onlyHardware, true);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.split).toBe('EQUIPAMENTO');
  });
});
