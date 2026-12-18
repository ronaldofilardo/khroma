import { describe, expect, it } from 'vitest';
import { toAccountDto } from './account-serialization';

const NOW = new Date('2026-12-15T12:00:00Z');
const PRICE = [{ validFrom: new Date('2026-01-01T00:00:00Z'), validTo: null, amount: '100.00' }];

describe('toAccountDto — linkedServiceState e estimatedComodatoInstallment', () => {
  it('calcula parcela de comodato e reflete estado ATIVO do servico filho no hardware pai', () => {
    const dto = toAccountDto(
      {
        id: 'acc-1', name: 'Condomínio', kind: 'CONDOMINIO', dueDay: 10, activationSplit: true,
        items: [
          {
            id: 'hw-1', productId: 'p-hw', parentItemId: null, description: 'Portão',
            serialNumber: 'SN-1', status: 'DESLIGADO', activationStatus: 'DESATIVADO',
            enabledAt: null, disabledAt: NOW, equipmentKit: null,
            product: { code: 'CAM-1', name: 'Câmera', active: true, isHardware: true, hasComodato: true, comodatoMonths: 24, equipmentPrice: '600.00', licensePrices: [] },
          },
          {
            id: 'svc-1', productId: 'p-svc', parentItemId: 'hw-1', description: 'LPR',
            serialNumber: null, status: 'LIGADO', activationStatus: 'ATIVO',
            enabledAt: NOW, disabledAt: null, equipmentKit: null,
            product: { code: 'SRV-1', name: 'LPR', active: true, isHardware: false, hasComodato: false, licensePrices: PRICE },
          },
        ],
      },
      NOW,
    );

    expect(dto.items[0]?.estimatedComodatoInstallment).toBe(25);
    expect(dto.items[0]?.linkedServiceState).toBe('ATIVO');
  });

  it('reflete AGUARDANDO_PAGAMENTO via servico compartilhado de kit', () => {
    const dto = toAccountDto(
      {
        id: 'acc-1', name: 'Empresa', kind: 'EMPRESA', dueDay: 15, activationSplit: true,
        items: [
          {
            id: 'hw-kit', productId: 'p-hw', parentItemId: null, description: 'Totem',
            serialNumber: 'SN-2', status: 'DESLIGADO', activationStatus: 'DESATIVADO',
            enabledAt: null, disabledAt: NOW, equipmentKit: { id: 'kit-1', name: 'Kit 1' },
            product: { code: 'TOT-1', name: 'Totem', active: true, isHardware: true, hasComodato: true, licensePrices: PRICE },
          },
          {
            id: 'svc-kit', productId: 'p-svc', parentItemId: null, description: 'Contador',
            serialNumber: null, status: 'LIGADO', activationStatus: 'AGUARDANDO_PAGAMENTO',
            enabledAt: NOW, disabledAt: null, equipmentKit: { id: 'kit-1', name: 'Kit 1' },
            product: { code: 'SRV-2', name: 'Contador', active: true, isHardware: false, hasComodato: false, licensePrices: PRICE },
          },
        ],
      },
      NOW,
    );

    expect(dto.items[0]?.estimatedComodatoInstallment).toBe(100);
    expect(dto.items[0]?.linkedServiceState).toBe('AGUARDANDO_PAGAMENTO');
    expect(dto.monthlyTotal).toBe(0);
  });
});
