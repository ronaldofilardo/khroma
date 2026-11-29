import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, REPORT_ID, buildSession, daysAgo, FROZEN_NOW } from './billing-test-data';
import { listBillingPanel } from './billing-panel';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  harness.systemCalls = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('listBillingPanel (Painel do Integrador) (parte 2)', () => {
  it('usa o prazo da política vigente em vez do padrão', async () => {
    const overdueCharge = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(10),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([overdueCharge]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([
      { blockAfterDays: 30, validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null },
    ]);
    harness.tx.charge.update.mockResolvedValue({ ...overdueCharge, status: 'VENCIDA' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.accessBlock.create).not.toHaveBeenCalled();
  });

  it('marca relatório vencido e bloqueia o integrador inteiro', async () => {
    const overdueReport = {
      id: REPORT_ID,
      dueDate: daysAgo(1),
      status: 'AGUARDANDO_PAGAMENTO',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([overdueReport]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.closingReport.update.mockResolvedValue({ ...overdueReport, status: 'VENCIDO' });
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.create.mockResolvedValue({ id: 'block-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, organizationId: 'org-1' },
      data: { status: 'VENCIDO' },
    });
    expect(harness.tx.accessBlock.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ scope: 'INTEGRADOR', consumerAccountId: null }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'MARK_REPORT_OVERDUE' }),
    });
  });

  it('recusa papel sem billing:read', async () => {
    await expect(listBillingPanel(buildSession('COORDENADOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(harness.permissions).toEqual([]);
    expect(harness.systemCalls).toBe(0);
  });

  it('recusa escopo que não é INTEGRADOR', async () => {
    await expect(listBillingPanel(buildSession('SUPORTE'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Operação exclusiva do Integrador.',
    });
    expect(harness.permissions).toEqual([]);
    expect(harness.systemCalls).toBe(0);
  });
});
