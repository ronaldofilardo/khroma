import { describe, it, expect, vi } from 'vitest';
import { listGestorPortfolioConsumers } from './gestor-portfolio-read';
import type { Session } from '@/server/session';

function buildGestorSession(): Session {
  return {
    sessionId: 'sess-gestor',
    userId: 'user-gestor',
    organizationId: 'org-gestor-01',
    role: 'GESTOR',
    scope: 'GESTOR',
    email: 'gestor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) => callback(activeMockTx)),
}));
vi.mock('@/lib/encrypt', () => ({
  decryptField: vi.fn((stored: string) => stored.replace(/^enc:/, '')),
}));

describe('Gestor Portfolio Consumers Read', () => {
  it('retorna lista vazia se gestor nao tiver integradores cadastrados', async () => {
    const mockTx = {
      organization: { findMany: vi.fn().mockResolvedValue([]) },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    const result = await listGestorPortfolioConsumers(session);

    expect(result.consumers.length).toBe(0);
    expect(result.integrators.length).toBe(0);
  });

  it('retorna consumidores com mascaramento de documento e contratos associados', async () => {
    const mockTx = {
      organization: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'integ-01', name: 'Integrador Alfa' },
        ]),
      },
      consumerAccount: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'cons-01',
            name: 'Padaria Central',
            documentEncrypted: 'enc:12345678901',
            phone: '11999998888',
            cep: '01310-100',
            addressNumber: '100',
            organizationId: 'integ-01',
            items: [{ id: 'contr-01', serialNumber: 'TOT-01', status: 'LIGADO', activationStatus: 'ATIVO' }],
            charges: [{ id: 'ch-01', status: 'PAGA' }],
          },
        ]),
      },
    };
    activeMockTx = mockTx;

    const session = buildGestorSession();
    const result = await listGestorPortfolioConsumers(session);

    expect(result.consumers.length).toBe(1);
    expect(result.consumers[0]).toMatchObject({
      name: 'Padaria Central',
      integratorName: 'Integrador Alfa',
      activeContractsCount: 1,
      documentMasked: expect.stringContaining('***'),
      latestChargeStatus: 'PAGA',
    });
  });

  it('recusa consulta de integrador fora da carteira do gestor (R-39)', async () => {
    activeMockTx = {
      organization: {
        findMany: vi.fn().mockResolvedValue([{ id: 'integ-01', name: 'Integrador Alfa' }]),
      },
    };

    await expect(
      listGestorPortfolioConsumers(buildGestorSession(), { integratorId: 'integ-outro' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
