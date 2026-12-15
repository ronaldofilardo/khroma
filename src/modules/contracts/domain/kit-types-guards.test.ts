import { describe, expect, it } from 'vitest';
import {
  appendToEquipmentKitInputSchema,
  createEquipmentKitInputSchema,
} from '../kit-types';

const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const KIT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const PRODUCT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

describe('kit-types guards (limite expandido e S/N de terceiros)', () => {
  it('recusa quantidade expandida acima de 20 na criação do kit', () => {
    const parsed = createEquipmentKitInputSchema.safeParse({
      consumerAccountId: ACCOUNT_ID,
      name: 'Kit grande',
      items: [
        {
          kind: 'catalogRequest',
          productId: PRODUCT_ID,
          description: 'Totem',
          quantity: 21,
          serviceIds: [],
        },
      ],
      serviceIds: [],
    });

    expect(parsed.success).toBe(false);
  });

  it('recusa quantidade expandida acima de 20 na soma de membros do append', () => {
    const parsed = appendToEquipmentKitInputSchema.safeParse({
      consumerAccountId: ACCOUNT_ID,
      kitId: KIT_ID,
      items: [
        { kind: 'catalogRequest', productId: PRODUCT_ID, description: 'Totem A', quantity: 12, serviceIds: [] },
        { kind: 'catalogRequest', productId: PRODUCT_ID, description: 'Totem B', quantity: 9, serviceIds: [] },
      ],
      serviceIds: [],
    });

    expect(parsed.success).toBe(false);
  });

  it('recusa S/N duplicado entre equipamentos Não Khroma no mesmo kit', () => {
    const parsed = createEquipmentKitInputSchema.safeParse({
      consumerAccountId: ACCOUNT_ID,
      name: 'Kit terceiros',
      items: [
        {
          kind: 'thirdParty',
          name: 'Câmera 1',
          manufacturer: 'Intelbras',
          serialNumber: 'SN-DUP-1',
          installationLocation: 'Portaria',
          serviceIds: [],
        },
        {
          kind: 'thirdParty',
          name: 'Câmera 2',
          manufacturer: 'Intelbras',
          serialNumber: 'SN-DUP-1',
          installationLocation: 'Garagem',
          serviceIds: [],
        },
      ],
      serviceIds: [],
    });

    expect(parsed.success).toBe(false);
  });
});
