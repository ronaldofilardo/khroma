import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAsaasBoleto } from './asaas-charge-creator';

afterEach(() => {
  vi.unstubAllEnvs();
});

const baseInput = {
  amount: 100,
  dueDate: new Date('2026-12-10T12:00:00.000Z'),
  description: 'Fechamento 2026-11',
  externalReference: 'rep-1',
};

describe('createAsaasBoleto (fail-closed em produção)', () => {
  it('gera asaas_sim_ em NODE_ENV=test sem apiKey ou customerId', async () => {
    const chargeId = await createAsaasBoleto(baseInput, undefined);
    expect(chargeId).toMatch(/^asaas_sim_/);
  });

  it('falha explicitamente em produção quando ASAAS_API_KEY está ausente', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(createAsaasBoleto({ ...baseInput, asaasCustomerId: 'cus_1' }, '')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });

  it('falha explicitamente em produção quando asaasCustomerId está ausente', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(createAsaasBoleto({ ...baseInput, asaasCustomerId: null }, 'api-key')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });
});
