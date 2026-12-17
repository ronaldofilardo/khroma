import { describe, expect, it } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { calculateKitPriceBreakdown } from './kit-pricing';

describe('kit basic service pricing', () => {
  it('counts a basic once per unit when it is also present in submitted add-ons', () => {
    const appService: ProductOptionDto = {
      id: 'service-app',
      code: 'KMS-0101',
      name: 'Personalização de APP',
      isHardware: false,
      hasComodato: false,
      currentPrice: 12,
      pricesByTerm: { 24: 12, 36: 10, 48: 8 },
      associatedServices: [],
    };
    const hardware: ProductOptionDto = {
      id: 'hardware-router',
      code: 'KME-0206',
      name: 'Roteador 4G',
      isHardware: true,
      hasComodato: true,
      currentPrice: 69,
      baseServices: [appService],
      associatedServices: [],
    };

    const result = calculateKitPriceBreakdown(
      true,
      [{
        kind: 'catalogRequest',
        productId: hardware.id,
        description: hardware.name,
        quantity: 2,
        serviceIds: [appService.id],
      }],
      [],
      [hardware, appService],
      35,
      36,
    );

    expect(result.serviceAmount).toBe(20);
    expect(result.chargeableServiceCount).toBe(2);
    expect(result.termMonths).toBe(36);
  });
});
