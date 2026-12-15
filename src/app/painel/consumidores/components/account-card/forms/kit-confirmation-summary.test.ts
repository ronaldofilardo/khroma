import { describe, expect, it, vi } from 'vitest';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { buildKitConfirmationSummary } from './kit-confirmation-summary';

describe('buildKitConfirmationSummary', () => {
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
        hasChargeableUse: true,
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
    expect(summary.clientMonthlyTotal).toBe(84.8);
  });
});
