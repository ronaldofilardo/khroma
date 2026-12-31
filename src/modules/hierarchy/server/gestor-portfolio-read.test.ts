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

const SAMPLE_CONSUMER = {
  id: 'cons-01',
  name: 'Padaria Central',
  documentEncrypted: 'enc:12345678901',
  phone: '11999998888',
  cep: '01310-100',
  addressNumber: '100',
  organizationId: 'integ-01',
  items: [{ id: 'contr-01', serialNumber: 'TOT-01', status: 'LIGADO', activationStatus: 'ATIVO' }],
};

describe('Gestor Portfolio Consumers Read', () => {
  it('retorna lista vazia se gestor nao tiver integradores cadastrados', async () => {
    activeMockTx = { organization: { findMany: vi.fn().mockResolvedValue([]) } };

    const result = await listGestorPortfolioConsumers(buildGestorSession());

    expect(result.consumers).toHaveLength(0);
    expect(result.totalCount).toBe(0);
    expect(result.totalPages).toBe(1);
    expect(result.hasMore).toBe(false);
  });

  it('retorna consumidores com mascaramento de documento e contagem real por integrador', async () => {
    activeMockTx = {
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'integ-01', name: 'Integrador Alfa' }]) },
      consumerAccount: {
        findMany: vi.fn().mockResolvedValue([SAMPLE_CONSUMER]),
        count: vi.fn().mockResolvedValue(120),
        groupBy: vi.fn().mockResolvedValue([{ organizationId: 'integ-01', _count: { _all: 120 } }]),
      },
      $queryRaw: vi.fn().mockResolvedValue([
        {
          id: 'ch-01', organizationId: 'integ-01', consumerAccountId: 'cons-01', channel: 'INTEGRADOR_ASAAS',
          status: 'PAGA', period: '2026-12', dueDate: new Date('2026-12-10T12:00:00Z'), paidAt: new Date(),
          installmentNumber: 1, totalInstallments: 12, installmentLabel: null,
          settlementSource: 'ASAAS_WEBHOOK', lastSyncedAt: new Date(), createdAt: new Date(),
        },
      ]),
    };

    const result = await listGestorPortfolioConsumers(buildGestorSession(), { page: 2, pageSize: 50 });

    expect(result.consumers[0]).toMatchObject({
      name: 'Padaria Central',
      integratorName: 'Integrador Alfa',
      activeContractsCount: 1,
      documentMasked: expect.stringContaining('***'),
      latestChargeStatus: 'PAGA',
    });
    expect(result.totalCount).toBe(120);
    expect(result.totalPages).toBe(3);
    expect(result.hasMore).toBe(true);
    expect(result.consumerCountsByIntegrator).toEqual({ 'integ-01': 120 });
  });

  it('sanitiza pagina nao numerica para pagina 1 sem passar NaN ao Prisma', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    activeMockTx = {
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'integ-01', name: 'Integrador Alfa' }]) },
      consumerAccount: {
        findMany,
        count: vi.fn().mockResolvedValue(0),
        groupBy: vi.fn().mockResolvedValue([]),
      },
    };

    const result = await listGestorPortfolioConsumers(buildGestorSession(), { page: Number('abc') });

    expect(result.page).toBe(1);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 50 }));
  });

  it('recusa consulta de integrador fora da carteira do gestor (R-39)', async () => {
    activeMockTx = {
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'integ-01', name: 'Integrador Alfa' }]) },
    };

    await expect(
      listGestorPortfolioConsumers(buildGestorSession(), { integratorId: 'integ-outro' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
