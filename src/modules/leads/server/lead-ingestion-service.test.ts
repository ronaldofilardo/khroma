import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  executeSystemTransaction: vi.fn(),
  leadFindMany: vi.fn(),
  leadCreate: vi.fn(),
  dddRouteFindMany: vi.fn(),
  notifyLeadIngested: vi.fn().mockResolvedValue(undefined),
  prismaLeadFindMany: vi.fn(),
  prismaLeadCreate: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: { lead: { findMany: mocks.prismaLeadFindMany, create: mocks.prismaLeadCreate } },
}));
vi.mock('@/server/tenant-transaction', () => ({
  executeSystemTransaction: mocks.executeSystemTransaction,
}));
vi.mock('./lead-notification-hooks', () => ({
  notifyLeadIngested: mocks.notifyLeadIngested,
}));

import { ingestLead } from './lead-ingestion-service';

const validPayload = {
  name: 'Maria Silva',
  email: 'maria@exemplo.com',
  phone: '11999998888',
  origin: 'landing-page',
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.executeSystemTransaction.mockImplementation(async (cb) =>
    cb({
      lead: { findMany: mocks.leadFindMany, create: mocks.leadCreate },
      dddRoute: { findMany: mocks.dddRouteFindMany },
    }),
  );
});

describe('ingestLead', () => {
  it('verifica duplicidade e cria DUPLICATE exclusivamente em executeSystemTransaction', async () => {
    mocks.leadFindMany.mockResolvedValue([{ id: 'orig-1', createdAt: new Date() }]);
    mocks.leadCreate.mockResolvedValue({ id: 'dup-1', status: 'DUPLICATE', ddd: '11' });

    const result = await ingestLead(validPayload, '127.0.0.1');
    expect(result).toEqual({ leadId: 'dup-1', status: 'DUPLICATE', ddd: '11' });
    expect(mocks.executeSystemTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.prismaLeadFindMany).not.toHaveBeenCalled();
    expect(mocks.prismaLeadCreate).not.toHaveBeenCalled();
    expect(mocks.notifyLeadIngested).not.toHaveBeenCalled();
  });

  it('roteia e cria lead ASSIGNED dentro de executeSystemTransaction', async () => {
    mocks.leadFindMany.mockResolvedValue([]);
    mocks.dddRouteFindMany.mockResolvedValue([
      { ddd: '11', responsibleOrgId: 'org-ges-1', responsibleType: 'GESTOR', active: true },
    ]);
    mocks.leadCreate.mockResolvedValue({
      id: 'lead-2', name: 'Maria Silva', ddd: '11', status: 'ASSIGNED', assignedOrgId: 'org-ges-1',
    });

    const result = await ingestLead(validPayload, '127.0.0.1');
    expect(result).toEqual({ leadId: 'lead-2', status: 'ASSIGNED', ddd: '11' });
    expect(mocks.executeSystemTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.prismaLeadFindMany).not.toHaveBeenCalled();
    expect(mocks.prismaLeadCreate).not.toHaveBeenCalled();
    expect(mocks.notifyLeadIngested).toHaveBeenCalledTimes(1);
  });
});
