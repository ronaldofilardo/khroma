import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { listIntegratorBillingCards } from './faturamento-integrator-cards-service';

const repoMock = vi.hoisted(() => vi.fn());
const mapMock = vi.hoisted(() => vi.fn());

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb({})),
}));
vi.mock('./faturamento-integrator-cards-repository', () => ({ queryIntegratorCardsRaw: repoMock }));
vi.mock('./faturamento-integrator-cards-mapper', () => ({ buildIntegratorBillingCard: mapMock }));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'o-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

function setupRaw() {
  repoMock.mockResolvedValueOnce({
    managers: [{ id: 'm-1', name: 'Mgr' }],
    integrators: [{ id: 'i-1' }, { id: 'i-2' }],
    blocks: [{ organizationId: 'i-1' }],
    paidCounts: [{ consumerAccountId: 'ca-1', _count: { _all: 1 } }],
    reports: [
      { organizationId: 'i-1', status: 'QUITADO', openDisputesCount: 0 },
      { organizationId: 'i-1', status: 'GERADO', openDisputesCount: 0 },
    ],
  });
}

describe('listIntegratorBillingCards', () => {
  it('bloqueia não-SUPORTE', async () => {
    await expect(listIntegratorBillingCards({ ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it.each([
    ['BLOCKED', { period: '2026-12', search: 'Alfa', managerId: 'CUSTODY', settlementDay: 'NONE', cardStatus: 'BLOCKED' }, 1],
    ['NO_CLOSING', { period: 'bad', managerId: 'm-1', settlementDay: 'TODAY', cardStatus: 'NO_CLOSING' }, 1],
    ['OPEN_DISPUTES', { settlementDay: '15', cardStatus: 'OPEN_DISPUTES' }, 1],
    ['CLOSING_QUITADO', { cardStatus: 'CLOSING_QUITADO' }, 1],
    ['ACTIVE', { cardStatus: 'ACTIVE' }, 1],
    ['sem filtro', {}, 2],
  ])('aplica filtros e status %s', async (_label, filters, expectedLen) => {
    setupRaw();
    mapMock
      .mockReturnValueOnce({ isBlocked: true, closing: { status: 'QUITADO', openDisputesCount: 2 }, operationalStatus: 'ACTIVE' })
      .mockReturnValueOnce({ isBlocked: false, closing: null, operationalStatus: 'INACTIVE' });
    const res = await listIntegratorBillingCards(SUPORTE, filters);
    expect(res.cards).toHaveLength(expectedLen);
  });
});
