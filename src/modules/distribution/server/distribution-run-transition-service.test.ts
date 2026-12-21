import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import type { Session } from '@/server/session';
import { ConflictError } from '@/server/errors';

const RUN_ID = '11111111-1111-4111-8111-111111111111';
const mocks = vi.hoisted(() => ({
  runFindUnique: vi.fn(),
  runUpdate: vi.fn(),
  lineUpdateMany: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(async (_session, _perm, cb) =>
    cb({
      distributionRun: { findUnique: mocks.runFindUnique, update: mocks.runUpdate },
      distributionLine: { updateMany: mocks.lineUpdateMany },
      auditLog: { create: mocks.auditCreate },
    }),
  ),
}));

import { markDistributionRunPaid } from './distribution-run-transition-service';

const supportSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-sup-1',
  email: 'sup@khroma.test',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  organizationId: 'org-sup',
  expiresAt: new Date('2027-01-01T00:00:00Z'),
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('markDistributionRunPaid', () => {
  it('bloqueia pagamento do lote quando há linha de FORNECEDOR ou GESTOR sem NF validada', async () => {
    mocks.runFindUnique.mockResolvedValue({
      id: RUN_ID,
      status: 'PREVISTO',
      period: '2026-12',
      productCode: 'KMS-01',
      baseAmount: 100,
      paidAt: null,
      reconciledAt: null,
      lines: [
        { id: 'l1', actor: 'SUPORTE', status: 'PREVISTO', invoiceStatus: 'DISPENSADA', amount: 50 },
        { id: 'l2', actor: 'GESTOR', status: 'PREVISTO', invoiceStatus: 'AGUARDANDO_NF', amount: 50 },
      ],
    });
    await expect(markDistributionRunPaid(supportSession, { runId: RUN_ID })).rejects.toThrow(ConflictError);
    expect(mocks.runUpdate).not.toHaveBeenCalled();
    expect(mocks.lineUpdateMany).not.toHaveBeenCalled();
  });

  it('marca lote e linhas como PAGO preenchendo paidAt quando todas as NFs estão validadas', async () => {
    mocks.runFindUnique.mockResolvedValue({
      id: RUN_ID,
      status: 'PREVISTO',
      period: '2026-12',
      productCode: 'KMS-01',
      baseAmount: 100,
      paidAt: null,
      reconciledAt: null,
      lines: [
        { id: 'l1', actor: 'SUPORTE', status: 'PREVISTO', invoiceStatus: 'DISPENSADA', amount: 50 },
        { id: 'l2', actor: 'FORNECEDOR', status: 'PREVISTO', invoiceStatus: 'NF_VALIDADA', amount: 50 },
      ],
    });
    mocks.runUpdate.mockResolvedValue({ id: RUN_ID, status: 'PAGO', paidAt: new Date(), reconciledAt: null });

    const res = await markDistributionRunPaid(supportSession, { runId: RUN_ID });
    expect(res.status).toBe('PAGO');
    expect(mocks.runUpdate).toHaveBeenCalledWith(expect.objectContaining({ where: { id: RUN_ID, status: 'PREVISTO' } }));
    expect(mocks.lineUpdateMany).toHaveBeenCalledWith({
      where: { runId: RUN_ID, status: 'PREVISTO' },
      data: { status: 'PAGO', paidAt: expect.any(Date) },
    });
  });

  it('converte P2025 em ConflictError na corrida concorrente', async () => {
    mocks.runFindUnique.mockResolvedValue({
      id: RUN_ID,
      status: 'PREVISTO',
      period: '2026-12',
      productCode: 'KMS-01',
      baseAmount: 100,
      paidAt: null,
      reconciledAt: null,
      lines: [{ id: 'l1', actor: 'SUPORTE', status: 'PREVISTO', invoiceStatus: 'DISPENSADA', amount: 100 }],
    });
    mocks.runUpdate.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Record not found', { code: 'P2025', clientVersion: '6.16.0' }),
    );
    await expect(markDistributionRunPaid(supportSession, { runId: RUN_ID })).rejects.toThrow(ConflictError);
    expect(mocks.lineUpdateMany).not.toHaveBeenCalled();
  });
});
