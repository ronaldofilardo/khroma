import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  queryDistributorOperationalStockTx,
  queryDistributorReceivedRequestsTx,
  queryDistributorReceivedTabTx,
  queryDistributorSentRequestsTx,
  queryGestorIntegratorsTx,
} from './distributor-distribution-tab-repository';

const mockTx = {
  organization: { findMany: vi.fn() },
  equipmentInventory: { findMany: vi.fn() },
  equipmentRequest: { findMany: vi.fn() },
} as unknown as TenantTransaction;

const gestorSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-g',
  organizationId: 'org-g',
  email: 'g@khroma.local',
  role: 'GESTOR', scope: 'GESTOR',
};

const suporteSession: Session = {
  ...gestorSession,
  role: 'SUPORTE',
  scope: 'SUPORTE',
};

describe('distributor-distribution-tab-repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('consulta integradores do gestor em ordem alfabética', async () => {
    vi.mocked(mockTx.organization.findMany).mockResolvedValue([]);
    await queryGestorIntegratorsTx(mockTx, 'org-g');
    expect(mockTx.organization.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { managerId: 'org-g', deletedAt: null } }),
    );
  });

  it('consulta estoque operacional do distribuidor com limite padrão', async () => {
    vi.mocked(mockTx.equipmentInventory.findMany).mockResolvedValue([]);
    await queryDistributorOperationalStockTx(mockTx, 'org-g');
    expect(mockTx.equipmentInventory.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 150, where: expect.objectContaining({ distributorOrgId: 'org-g' }) }),
    );
  });

  it('filtra solicitações recebidas por targetOrgId para GESTOR e global para SUPORTE', async () => {
    vi.mocked(mockTx.equipmentRequest.findMany).mockResolvedValue([]);
    await queryDistributorReceivedRequestsTx(mockTx, gestorSession, { page: 0, pageSize: 200 });
    expect(mockTx.equipmentRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 0,
        take: 100,
        where: { destination: 'GESTOR_DISTRIBUIDOR', targetOrgId: 'org-g', deletedAt: null },
      }),
    );

    await queryDistributorReceivedRequestsTx(mockTx, suporteSession, { page: 2, pageSize: 20 });
    expect(mockTx.equipmentRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 20,
        take: 20,
        where: { destination: 'GESTOR_DISTRIBUIDOR', deletedAt: null },
      }),
    );
  });

  it('consulta solicitações enviadas e aba recebida combinada', async () => {
    vi.mocked(mockTx.equipmentRequest.findMany).mockResolvedValue([{ id: 'req-1' }] as never);
    vi.mocked(mockTx.equipmentInventory.findMany).mockResolvedValue([{ id: 'inv-1' }] as never);

    await queryDistributorSentRequestsTx(mockTx, 'org-g');
    const tab = await queryDistributorReceivedTabTx(mockTx, gestorSession);

    expect(tab).toEqual({ receivedRequests: [{ id: 'req-1' }], operationalStock: [{ id: 'inv-1' }] });
  });
});
