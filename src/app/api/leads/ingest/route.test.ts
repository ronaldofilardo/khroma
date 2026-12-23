import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/modules/leads/server/lead-ingestion-service', () => ({
  ingestLead: vi.fn(),
}));

import { POST } from './route';

describe('POST /api/leads/ingest', () => {
  const originalSecret = process.env.LEAD_INGESTION_SECRET;

  afterEach(() => {
    process.env.LEAD_INGESTION_SECRET = originalSecret;
  });

  it('falha fechado com 401 quando LEAD_INGESTION_SECRET não está definida', async () => {
    delete process.env.LEAD_INGESTION_SECRET;
    const req = new Request('http://localhost:3000/api/leads/ingest', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Teste' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('rejeita com 401 quando o header x-khroma-lead-secret é inválido', async () => {
    process.env.LEAD_INGESTION_SECRET = 'segredo-forte-leads';
    const req = new Request('http://localhost:3000/api/leads/ingest', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-khroma-lead-secret': 'errado' },
      body: JSON.stringify({ name: 'Teste' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });
});
