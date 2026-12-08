import { describe, it, expect } from 'vitest';
import { evaluateEntitlementSignal } from './entitlement-rules';
import { calculateRmaComodatoTransfer, validateRmaSerials } from './rma-comodato-rules';

describe('Entitlement Rules (Sinal de Licença Khroma)', () => {
  it('libera sinal (ACTIVE e STREAMING_ALLOWED) quando tudo está regular', () => {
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
  });

  it('revoga sinal (HARDWARE_NOT_FOUND) se S/N não existe no inventário do Suporte', () => {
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

  it('revoga sinal (INTEGRATOR_DEFAULT) se o integrador tiver fechamento pendente', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'TOT-001',
      equipmentFound: true,
      equipmentStatus: 'INSTALADO',
      itemStatus: 'LIGADO',
      hasIntegratorBlock: true,
      hasConsumerBlock: false,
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

  it('calcula herança de meses de comodato em troca RMA', () => {
    const transfer = calculateRmaComodatoTransfer(24, 6);
    expect(transfer.remainingMonths).toBe(18);
    expect(transfer.newMonthsElapsed).toBe(6);
  });

  it('valida rejeição de números de série duplicados no RMA', () => {
    const check = validateRmaSerials('TOT-001', 'tot-001');
    expect(check.valid).toBe(false);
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
