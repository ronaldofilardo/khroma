import { describe, it, expect } from 'vitest';
import { simulateSignal } from './signal-simulator-service';
import type { TenantTransaction } from '@/server/tenant-transaction';

describe('Signal Simulator Service (Motor de Simulação de Entitlement)', () => {
  const dummyTx = { equipmentInventory: null } as unknown as TenantTransaction;

  it('gera sinal ativo no cenário NORMAL', async () => {
    const res = await simulateSignal(dummyTx, 'TOT-001', 'NORMAL');
    expect(res.signal.authorized).toBe(true);
    expect(res.signal.status).toBe('ACTIVE');
    expect(res.signal.actionForPartner).toBe('STREAMING_ALLOWED');
    expect(res.metadata.productCode).toBe('TOT01');
    expect(res.metadata.serviceCode).toBe('MON01');
  });

  it('gera corte imediato no cenário INADIMPLENCIA_INTEGRADOR', async () => {
    const res = await simulateSignal(dummyTx, 'TOT-001', 'INADIMPLENCIA_INTEGRADOR');
    expect(res.signal.authorized).toBe(false);
    expect(res.signal.status).toBe('INTEGRATOR_DEFAULT');
    expect(res.signal.actionForPartner).toBe('STREAMING_TERMINATED');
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
