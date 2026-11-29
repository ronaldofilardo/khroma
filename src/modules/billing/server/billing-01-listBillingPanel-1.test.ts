import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, buildSession, daysAgo, FROZEN_NOW } from './billing-test-data';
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

describe('listBillingPanel (Painel do Integrador) (parte 1)', () => {
  it('avalia o acesso e devolve contas, cobranças, relatórios e blocos', async () => {
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await listBillingPanel(buildSession());

    expect(result).toEqual({ accounts: [], charges: [], reports: [], openBlocks: [] });
    expect(harness.permissions).toEqual(['billing:read']);
    expect(harness.systemCalls).toBe(1);
  });

  it('marca cobrança EMITIDA vencida como VENCIDA sem bloquear a conta', async () => {
    const overdueCharge = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(1),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([overdueCharge]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.charge.update.mockResolvedValue({ ...overdueCharge, status: 'VENCIDA' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'VENCIDA' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'MARK_CHARGE_OVERDUE', actorId: null }),
    });
    expect(harness.tx.accessBlock.create).not.toHaveBeenCalled();
  });

  it('abre bloco de conta após o prazo da política', async () => {
    const longOverdue = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(10),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([longOverdue]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.charge.update.mockResolvedValue({ ...longOverdue, status: 'VENCIDA' });
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.create.mockResolvedValue({ id: 'block-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.accessBlock.create).toHaveBeenCalledWith({
      data: {
        organizationId: 'org-1',
        scope: 'CONTA',
        consumerAccountId: ACCOUNT_ID,
        reason: 'Cobrança do consumidor sem quitação após o prazo da política.',
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'BLOCK_ACCESS', entityType: 'AccessBlock' }),
    });
  });

  it('não abre bloco duplicado quando já existe bloco aberto', async () => {
    const longOverdue = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(10),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([longOverdue]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.charge.update.mockResolvedValue({ ...longOverdue, status: 'VENCIDA' });
    harness.tx.accessBlock.findFirst.mockResolvedValue({ id: 'block-open' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.accessBlock.create).not.toHaveBeenCalled();
  });
});
