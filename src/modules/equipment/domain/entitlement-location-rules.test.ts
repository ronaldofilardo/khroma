import { describe, expect, it } from 'vitest';
import { evaluateEntitlementSignal } from './entitlement-rules';

describe('Entitlement Rules — AGUARDANDO_LOCALIZACAO', () => {
  it('bloqueia streaming na Xeqmate quando ativação aguarda localização', () => {
    const signal = evaluateEntitlementSignal({
      serialNumber: 'TOT-001',
      equipmentFound: true,
      equipmentStatus: 'INSTALADO',
      itemStatus: 'LIGADO',
      activationStatus: 'AGUARDANDO_LOCALIZACAO',
      hasIntegratorBlock: false,
      hasConsumerBlock: false,
    });
    expect(signal.authorized).toBe(false);
    expect(signal.status).toBe('LOCATION_PENDING');
    expect(signal.actionForPartner).toBe('STREAMING_TERMINATED');
  });
});
