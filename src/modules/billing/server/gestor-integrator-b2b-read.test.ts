import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenError, NotFoundError } from '@/server/errors';
import type { Session } from '@/server/session';

const txMock = {
  organization: { findFirst: vi.fn() },
  closingReport: { findMany: vi.fn() },
  comodatoCharge: { findMany: vi.fn() },
  comodatoWithdrawal: { findMany: vi.fn() },
  consumerAccount: { findMany: vi.fn() },
  $queryRaw: vi.fn(),
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s: Session, _p: string, fn: (tx: typeof txMock) => unknown) => fn(txMock)),
}));

import { getGestorIntegratorB2bSummary } from './gestor-integrator-b2b-read';

const NOW = new Date('2026-12-20T15:00:00Z');
const GESTOR: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'mgr-1',
  role: 'GESTOR', scope: 'GESTOR', email: 'g@khroma.test', expiresAt: new Date('2099-01-01T00:00:00Z'),
};

describe('getGestorIntegratorB2bSummary', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bloqueia INTEGRADOR e retorna NotFoundError fora da carteira', async () => {
    await expect(
      getGestorIntegratorB2bSummary({ ...GESTOR, role: 'INTEGRADOR', scope: 'INTEGRADOR' }, 'int-1', NOW),
    ).rejects.toThrow(ForbiddenError);

    txMock.organization.findFirst.mockResolvedValueOnce(null);
    await expect(getGestorIntegratorB2bSummary(GESTOR, 'int-out', NOW)).rejects.toThrow(NotFoundError);
  });

  it('carrega fechamentos, comodatos, retiradas e 1ª licença sem totalAmount', async () => {
    txMock.organization.findFirst.mockResolvedValueOnce({ id: 'int-1' });
    txMock.closingReport.findMany.mockResolvedValueOnce([
      {
        id: 'cl-1', period: '2026-12', version: 1, status: 'VENCIDO', totalAmount: 900, heldAmount: 100,
        cutoffDate: null, dueDate: new Date('2026-12-10T12:00:00Z'), paidAt: null,
        complementCharges: [{ id: 'cp-1', amount: 50, dueDate: new Date('2026-12-25T12:00:00Z'), status: 'EMITIDA', paidAt: null }],
      },
    ]);
    txMock.comodatoCharge.findMany.mockResolvedValueOnce([
      {
        id: 'cm-1', quantity: 2, totalAmount: 400, status: 'EMITIDA',
        product: { code: 'CAM-1', name: 'Camera' },
        installments: [
          { dueDate: new Date('2026-11-10T12:00:00Z'), status: 'PAGA', integratorReportedPaidAt: null },
          { dueDate: new Date('2026-12-10T12:00:00Z'), status: 'VENCIDA', integratorReportedPaidAt: null },
          { dueDate: new Date('2027-01-10T12:00:00Z'), status: 'EMITIDA', integratorReportedPaidAt: NOW },
        ],
      },
    ]);
    txMock.comodatoWithdrawal.findMany.mockResolvedValueOnce([
      {
        id: 'wd-1', status: 'AGUARDANDO_DESTINO', remainingInstallments: 2, installmentAmount: 100,
        returnDeadlineAt: new Date('2026-12-15T12:00:00Z'), penaltyAmount: null,
        inventory: { serialNumber: 'SN-1', product: { name: 'Camera' } },
      },
      {
        id: 'wd-2', status: 'DEVOLVIDO', remainingInstallments: 2, installmentAmount: 100,
        returnDeadlineAt: new Date('2026-12-01T12:00:00Z'), penaltyAmount: null,
        inventory: { serialNumber: 'SN-2', product: { name: 'Camera' } },
      },
    ]);
    txMock.consumerAccount.findMany.mockResolvedValueOnce([{ id: 'con-1', name: 'Condominio Sol' }]);
    txMock.$queryRaw.mockResolvedValueOnce([
      {
        id: 'ch-1', organizationId: 'int-1', consumerAccountId: 'con-1', channel: 'ASAAS', status: 'EMITIDA',
        split: 'EQUIPAMENTO', period: '2026-12', dueDate: new Date('2026-12-22T12:00:00Z'), paidAt: null,
        boletoSentAt: NOW, integratorReportedPaidAt: null, installmentNumber: 1, totalInstallments: 12,
        installmentLabel: null, settlementSource: null, lastSyncedAt: null, createdAt: NOW,
      },
      {
        id: 'ch-2', organizationId: 'int-1', consumerAccountId: 'con-1', channel: 'ASAAS', status: 'ESTORNADA',
        split: 'SERVICO', period: '2026-12', dueDate: new Date('2026-12-22T12:00:00Z'), paidAt: null,
        boletoSentAt: null, integratorReportedPaidAt: null, installmentNumber: 1, totalInstallments: 12,
        installmentLabel: null, settlementSource: null, lastSyncedAt: null, createdAt: NOW,
      },
    ]);

    const result = await getGestorIntegratorB2bSummary(GESTOR, 'int-1', NOW);
    expect(txMock.closingReport.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ organizationId: 'int-1' }) }),
    );
    expect(result.closings[0]?.complements).toHaveLength(1);
    expect(result.comodatos[0]).toMatchObject({ paidCount: 1, overdueCount: 1, reportedCount: 1, totalInstallments: 3 });
    expect(result.withdrawals.map((wd) => wd.isOverdue)).toEqual([true, false]);
    expect(result.firstLicenses).toHaveLength(1);
    expect(result.firstLicenses[0]?.consumerName).toBe('Condominio Sol');
    expect(JSON.stringify(result.firstLicenses)).not.toContain('totalAmount');
  });
});
