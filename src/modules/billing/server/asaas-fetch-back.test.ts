import { describe, expect, it } from 'vitest';
import { verifyAsaasPayment } from './asaas-fetch-back';

describe('asaas-fetch-back (R-30 Consulta Ativa)', () => {
  it('confirma automaticamente pagamentos simulados (asaas_sim_*)', async () => {
    const result = await verifyAsaasPayment('asaas_sim_01', 'fake-key');
    expect(result.confirmed).toBe(true);
    expect(result.status).toBe('RECEIVED');
  });

  it('confirma quando não há API key configurada no ambiente local/teste', async () => {
    const result = await verifyAsaasPayment('pay_123', '');
    expect(result.confirmed).toBe(true);
  });

  it('rejeita pagamento quando resposta HTTP é diferente de 200', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: 'not_found' }), { status: 404 });

    try {
      const result = await verifyAsaasPayment('pay_nonexistent', 'valid-api-key');
      expect(result.confirmed).toBe(false);
      expect(result.status).toBe('HTTP_404');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('confirma pagamento com status CONFIRMED no Asaas', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ status: 'CONFIRMED', value: 150.0 }), { status: 200 });

    try {
      const result = await verifyAsaasPayment('pay_confirmed', 'valid-api-key');
      expect(result.confirmed).toBe(true);
      expect(result.value).toBe(150.0);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
