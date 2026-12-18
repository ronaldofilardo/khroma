import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { collectPaidComplementSeeds } from './distribution-complement-seeds';
import { loadQuitadoReports } from './distribution-seed-collection-service';
import { generateDistributionRun } from './distribution-generation-service';

const mocks = vi.hoisted(() => ({
  tx: {
    distributionRun: { findMany: vi.fn() },
    closingReport: { findMany: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (_session: unknown, _permission: string, cb: (tx: unknown) => Promise<unknown>) => cb(mocks.tx),
  ),
}));

const SUPPORT_SESSION = {
  sessionId: 'sess-1',
  userId: 'sup-1',
  organizationId: 'org-sup',
  role: 'SUPORTE' as const,
  scope: 'SUPORTE' as const,
  email: 'suporte@khroma.app',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};

describe('Slice 1 — integridade da distribuição (G1 e pró-rata complementar)', () => {
  it('loadQuitadoReports exclui ABERTA/CANCELADA e CONFIRMADA não cobrada ou via complementar', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const fakeTx = { closingReport: { findMany } } as unknown as TenantTransaction;

    await loadQuitadoReports(fakeTx, '2026-12');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          disputes: {
            where: {
              OR: [
                { status: { in: ['ABERTA', 'CANCELADA'] } },
                { status: 'CONFIRMADA', chargedAt: null },
                { status: 'CONFIRMADA', complementChargeId: { not: null } },
              ],
            },
            select: { lineId: true, status: true },
          },
        }),
      }),
    );
  });

  it('recusa apuração quando existe contestação ABERTA em fechamento quitado', async () => {
    mocks.tx.distributionRun.findMany.mockResolvedValue([]);
    mocks.tx.closingReport.findMany.mockResolvedValue([
      { id: 'rep-1', organizationId: 'int-1', managerId: 'mgr-1', lines: [], disputes: [{ lineId: 'l-1', status: 'ABERTA' }] },
    ]);

    await expect(generateDistributionRun(SUPPORT_SESSION, { period: '2026-12' })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('collectPaidComplementSeeds proporcionaliza effectiveUnits para linhas pró-rata (ciclo 2)', async () => {
    const at = new Date('2026-12-15T00:00:00.000Z');
    const fakeTx = {
      organization: { findMany: vi.fn().mockResolvedValue([{ id: 'mgr-1', name: 'Gestor', commissionPercent: 10 }]) },
      consumerAccount: { findMany: vi.fn().mockResolvedValue([{ id: 'acc-1', contractTermMonths: 24 }]) },
      licensePrice: {
        findMany: vi.fn().mockResolvedValue([
          { productId: 'prod-1', termMonths: 24, validFrom: new Date('2026-12-01T00:00:00.000Z'), validTo: null, amount: 100 },
        ]),
      },
      closingComplementCharge: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 'comp-1',
            organizationId: 'int-1',
            report: { id: 'rep-1', managerId: 'mgr-1' },
            disputes: [
              {
                line: {
                  productId: 'prod-1', consumerAccountId: 'acc-1', licenseCycle: 2,
                  quantity: 1, amount: 40, informational: false,
                },
              },
            ],
          },
        ]),
      },
    } as unknown as TenantTransaction;

    const seeds = new Map();
    await collectPaidComplementSeeds(fakeTx, '2026-12', seeds, at);

    expect(seeds.get('prod-1')?.contributions[0]).toMatchObject({
      reportId: 'complement:comp-1',
      effectiveLicenseUnits: 0.4,
      amount: 40,
    });
  });
});
