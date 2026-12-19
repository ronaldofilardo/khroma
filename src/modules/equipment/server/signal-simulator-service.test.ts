import { describe, it, expect } from 'vitest';
import { simulateSignal } from './signal-simulator-service';
import type { TenantTransaction } from '@/server/tenant-transaction';

describe('Signal Simulator Service (Motor de Simulação XEQMATE)', () => {
  const dummyTx = { equipmentInventory: null } as unknown as TenantTransaction;

  it('gera envelope assinado XEQMATE com códigos dinâmicos do catálogo no cenário NORMAL', async () => {
    const res = await simulateSignal(dummyTx, 'TOT-001', 'NORMAL', {
      productCode: 'KME-0202',
      serviceCode: 'KMS-0104',
    });
    expect(res.signal.authorized).toBe(true);
    expect(res.signal.status).toBe('ACTIVE');
    expect(res.metadata.productCode).toBe('KME-0202');
    expect(res.metadata.serviceCode).toBe('KMS-0104');
    expect(res.envelope.partner).toBe('XEQMATE');
    expect(res.envelope.signature.length).toBe(64);
  });

  it('autoriza câmera de terceiro no cenário CAMERA_TERCEIRO', async () => {
    const res = await simulateSignal(dummyTx, 'CAM-EXT-10', 'CAMERA_TERCEIRO');
    expect(res.signal.authorized).toBe(true);
    expect(res.metadata.hardwareOrigin).toBe('THIRD_PARTY');
    expect(res.envelope.target.hardwareOrigin).toBe('THIRD_PARTY');
  });

  it('corta sinal no cenário COMODATO_VENCIDO', async () => {
    const res = await simulateSignal(dummyTx, 'TOT-001', 'COMODATO_VENCIDO');
    expect(res.signal.authorized).toBe(false);
    expect(res.signal.status).toBe('INTEGRATOR_DEFAULT');
    expect(res.signal.actionForPartner).toBe('STREAMING_TERMINATED');
  });

  it('gera corte imediato no cenário INADIMPLENCIA_INTEGRADOR', async () => {
    const res = await simulateSignal(dummyTx, 'TOT-001', 'INADIMPLENCIA_INTEGRADOR');
    expect(res.signal.authorized).toBe(false);
    expect(res.signal.status).toBe('INTEGRATOR_DEFAULT');
  });

  it('gera corte imediato no cenário INADIMPLENCIA_CONSUMIDOR', async () => {
    const res = await simulateSignal(dummyTx, 'TOT-001', 'INADIMPLENCIA_CONSUMIDOR');
    expect(res.signal.authorized).toBe(false);
    expect(res.signal.status).toBe('CONSUMER_DEFAULT');
  });

  it('calcula herança de saldo em cenário TROCA_RMA', async () => {
    const res = await simulateSignal(dummyTx, 'TOT-001', 'TROCA_RMA');
    expect(res.signal.authorized).toBe(false);
    expect(res.metadata.comodato.remainingMonths).toBe(18);
  });
});
