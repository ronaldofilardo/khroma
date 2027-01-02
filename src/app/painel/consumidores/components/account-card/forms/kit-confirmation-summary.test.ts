import { describe, expect, it, vi } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { buildKitConfirmationSummary } from './kit-confirmation-summary';
import { calculateKitPriceBreakdown } from './kit-pricing';

describe('buildKitConfirmationSummary', () => {
  it('shows each automatic basic service and its contract-term price in the kit review', () => {
    const products: ProductOptionDto[] = [
      {
        id: 'hw-router', code: 'KME-0206', name: 'Roteador 4G', isHardware: true,
        hasComodato: true, currentPrice: 49, pricesByTerm: { 24: 49, 36: 45, 48: 40 },
        baseServices: [{
          id: 'svc-app', code: 'KMS-0101', name: 'Personalização de APP',
          currentPrice: 39, pricesByTerm: { 24: 39, 36: 35.62, 48: 32.53 },
        }],
        associatedServices: [],
      },
      {
        id: 'svc-app', code: 'KMS-0101', name: 'Personalização de APP', isHardware: false,
        hasComodato: false, currentPrice: 39, pricesByTerm: { 24: 39, 36: 35.62, 48: 32.53 },
        associatedServices: [],
      },
    ];
    const member = {
      kind: 'catalogRequest' as const,
      productId: 'hw-router',
      description: 'Roteador 4G',
      quantity: 2,
      serviceIds: [],
    };
    const pricing = calculateKitPriceBreakdown(true, [member], [], products, 35, 36);
    const summary = buildKitConfirmationSummary({
      kitName: 'Kit Conectividade',
      members: [member],
      sharedServiceIds: [],
      products,
      pricing,
    });

    expect(summary.equipments[0]?.unitSupportAmount).toBe(45);
    expect(summary.equipments[0]?.services).toEqual([
      { name: 'Personalização de APP', monthlyAmount: 35.62, required: true },
    ]);
    expect(summary.supportMonthlyTotal).toBe(161.24);
  });

  it('consolida equipamentos × serviços e separa valores pagos ao Suporte e cobrados do Cliente Final', () => {
    const products: ProductOptionDto[] = [
      {
        id: 'hw-cam', code: 'KME-0205', name: 'Camera IP 2MP', isHardware: true,
        hasComodato: true, currentPrice: 24.66, associatedServices: [],
      },
      {
        id: 'srv-sos', code: 'KMS-0105', name: 'Botão S.O.S.', isHardware: false,
        hasComodato: false, currentPrice: 8.13, associatedServices: [],
      },
    ];

    const summary = buildKitConfirmationSummary({
      kitName: 'Kit Portaria',
      members: [{
        kind: 'catalog', productId: 'hw-cam', description: 'Cam 1',
        serialNumber: 'CAM-01', serviceIds: ['srv-sos'],
      }],
      sharedServiceIds: [],
      products,
      pricing: {
        equipmentAmount: 24.66, serviceAmount: 8.13, crmLicenseAmount: 35.62,
        total: 68.41, monthlyTotal: 68.41, potentialEquipmentCount: 1,
        chargeableServiceCount: 1, pendingApprovalCount: 0, pendingShipmentCount: 0,
        hasChargeableUse: true, termMonths: 36,
      },
      marginControl: {
        isLocked: false, marginPercent: 50, includeProducts: true, contractTermMonths: 36,
        dueDay: 10, onMarginPercentChange: vi.fn(), onIncludeProductsChange: vi.fn(), onContractTermChange: vi.fn(),
      },
    });

    expect(summary.termMonths).toBe(36);
    expect(summary.equipments).toHaveLength(1);
    expect(summary.equipments[0]?.services[0]?.name).toBe('Botão S.O.S.');
    expect(summary.supportMonthlyTotal).toBe(68.41);
    expect(summary.clientMonthlyTotal).toBe(84.81);
  });
});
