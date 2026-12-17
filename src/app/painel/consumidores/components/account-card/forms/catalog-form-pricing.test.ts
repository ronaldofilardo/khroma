import { describe, expect, it } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { computeCatalogPricing } from './catalog-form-pricing';

describe('computeCatalogPricing', () => {
  it('includes required basic service pricing once without treating KMS-0101 as CRM', () => {
    const hardware: ProductOptionDto = {
      id: 'hardware',
      code: 'KME-0206',
      name: 'Roteador 4G',
      isHardware: true,
      hasComodato: true,
      currentPrice: 69,
      baseServices: [{
        id: 'app',
        code: 'KMS-0101',
        name: 'Personalização de APP',
        currentPrice: 39,
      }],
      associatedServices: [],
    };
    const appService: ProductOptionDto = {
      id: 'app',
      code: 'KMS-0101',
      name: 'Personalização de APP',
      isHardware: false,
      hasComodato: false,
      currentPrice: 39,
      associatedServices: [],
    };
    const crmLicense: ProductOptionDto = {
      id: 'crm',
      code: 'KMC-0101',
      name: 'CRM',
      isHardware: false,
      hasComodato: true,
      currentPrice: 35,
      associatedServices: [],
    };

    const pricing = computeCatalogPricing({
      products: [hardware, appService, crmLicense],
      selectedProduct: hardware,
      selectedServiceIds: ['app'],
      hasEligibleUse: false,
    });

    expect(pricing.servicesPrice).toBe(39);
    expect(pricing.crmLicensePrice).toBe(35);
    expect(pricing.totalMonthlyEstimate).toBe(143);
  });
});
