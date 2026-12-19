import { describe, it, expect } from 'vitest';
import { evaluateEntitlementSignal } from './entitlement-rules';
import { calculateRmaComodatoTransfer, validateRmaSerials } from './rma-comodato-rules';

describe('Entitlement Rules (Sinal de Licença Khroma)', () => {
  it('libera sinal (ACTIVE e STREAMING_ALLOWED) com validUntil quando tudo está regular', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'TOT-001',
      equipmentFound: true,
      equipmentStatus: 'INSTALADO',
      itemStatus: 'LIGADO',
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
    });
    expect(signal.authorized).toBe(true);
    expect(signal.status).toBe('ACTIVE');
    expect(signal.actionForPartner).toBe('STREAMING_ALLOWED');
    expect(Date.parse(signal.validUntil)).toBeGreaterThan(Date.parse(signal.evaluatedAt));
  });

  it('libera câmera de terceiro (THIRD_PARTY) mesmo sem registro no EquipmentInventory', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'EXT-CAM-09',
      hardwareOrigin: 'THIRD_PARTY',
      equipmentFound: false,
      equipmentStatus: null,
      itemStatus: 'LIGADO',
      activationStatus: 'ATIVO',
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
    });
    expect(signal.authorized).toBe(true);
    expect(signal.status).toBe('ACTIVE');
  });

  it('revoga sinal (HARDWARE_NOT_FOUND) se S/N Khroma não existe no inventário', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'FAK-999',
      equipmentFound: false,
      equipmentStatus: null,
      itemStatus: 'LIGADO',
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
    });
    expect(signal.authorized).toBe(false);
    expect(signal.status).toBe('HARDWARE_NOT_FOUND');
    expect(signal.actionForPartner).toBe('STREAMING_TERMINATED');
  });

  it('revoga sinal (INTEGRATOR_DEFAULT) por comodato em atraso sem dicotomia com serviço', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'TOT-001',
      equipmentFound: true,
      equipmentStatus: 'INSTALADO',
      itemStatus: 'LIGADO',
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
      hasComodatoDefault: true,
    });
    expect(signal.authorized).toBe(false);
    expect(signal.status).toBe('INTEGRATOR_DEFAULT');
  });

  it('revoga sinal (CONSUMER_DEFAULT) se o consumidor final estiver bloqueado', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'TOT-001',
      equipmentFound: true,
      equipmentStatus: 'INSTALADO',
      itemStatus: 'LIGADO',
      hasIntegratorBlock: false,
      hasConsumerBlock: true,
    });
    expect(signal.authorized).toBe(false);
    expect(signal.status).toBe('CONSUMER_DEFAULT');
  });

  it('retorna PAYMENT_PENDING quando aguarda pagamento da 1ª licença', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'TOT-001',
      equipmentFound: true,
      equipmentStatus: 'INSTALADO',
      itemStatus: 'LIGADO',
      activationStatus: 'AGUARDANDO_PAGAMENTO',
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
    });
    expect(signal.authorized).toBe(false);
    expect(signal.status).toBe('PAYMENT_PENDING');
  });

  it('retorna SERVICE_REVOKED quando ativação está BLOQUEADO', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'TOT-001',
      equipmentFound: true,
      equipmentStatus: 'INSTALADO',
      itemStatus: 'LIGADO',
      activationStatus: 'BLOQUEADO',
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
    });
    expect(signal.authorized).toBe(false);
    expect(signal.status).toBe('SERVICE_REVOKED');
  });

  it('calcula herança de meses de comodato e rejeita S/N duplicado no RMA', () => {
    const transfer = calculateRmaComodatoTransfer(24, 6);
    expect(transfer.remainingMonths).toBe(18);
    expect(validateRmaSerials('TOT-001', 'tot-001').valid).toBe(false);
  });

  it.each(['EM_ESTOQUE', 'EM_TRANSITO_INTEGRADOR', 'CONSIGNADO_INTEGRADOR'] as const)(
    'revoga sinal (HARDWARE_INACTIVE) se equipamento estiver em %s',
    (equipmentStatus) => {
      const signal = evaluateEntitlementSignal({
        serialNumber: 'TOT-001',
        equipmentFound: true,
        equipmentStatus,
        itemStatus: 'LIGADO',
        hasIntegratorBlock: false,
        hasConsumerBlock: false,
      });
      expect(signal.authorized).toBe(false);
      expect(signal.status).toBe('HARDWARE_INACTIVE');
    },
  );
});
