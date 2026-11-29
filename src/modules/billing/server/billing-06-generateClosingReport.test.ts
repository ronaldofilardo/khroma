import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, REPORT_ID, itemRecord, buildSession, FROZEN_NOW } from './billing-test-data';
import { generateClosingReport } from './closing-report-generation-service';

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

describe('generateClosingReport (Fechamento mensal)', () => {
  it('gera retrato de licenças mais taxas e audita', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      { id: ACCOUNT_ID, name: 'Conta Alpha', items: [itemRecord] },
    ]);
    harness.tx.charge.findMany.mockResolvedValue([
      {
        id: CHARGE_ID,
        consumerAccountId: ACCOUNT_ID,
        period: '2026-10',
        consumerAccount: { name: 'Conta Alpha' },
        items: [{ id: 'fee-item-1' }],
      },
    ]);
    harness.tx.closingReport.create.mockResolvedValue({ id: REPORT_ID });

    const result = await generateClosingReport(buildSession(), { period: '2026-11' });

    expect(result.id).toBe(REPORT_ID);
    expect(harness.tx.closingReport.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-1',
        managerId: 'manager-1',
        period: '2026-11',
        totalAmount: 102,
        status: 'GERADO',
        lines: {
          create: [
            expect.objectContaining({ type: 'LICENSE', amount: 100, quantity: 1 }),
            expect.objectContaining({ type: 'FEE', amount: 2, chargeId: CHARGE_ID }),
          ],
        },
      }),
      include: { lines: true },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'GENERATE_CLOSING_REPORT',
        after: expect.objectContaining({ total: 102, licenseLines: 1, feeLines: 1 }),
      }),
    });
  });

  it('recusa período já fechado', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({ id: REPORT_ID });

    await expect(
      generateClosingReport(buildSession(), { period: '2026-11' }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Já existe fechamento para o período 2026-11.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });

  it('recusa ativo sem preço vigente', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      {
        id: ACCOUNT_ID,
        name: 'Conta Alpha',
        items: [{ ...itemRecord, product: { code: 'SOFT-1', active: true, licensePrices: [] } }],
      },
    ]);

    await expect(
      generateClosingReport(buildSession(), { period: '2026-11' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'Licença sem preço vigente: SOFT-1. Cadastre o preço no SUPORTE antes de gerar o fechamento.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });

  it('valida o período do fechamento', async () => {
    await expect(generateClosingReport(buildSession(), { period: '2026-13' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para fechamento.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(
      generateClosingReport(buildSession('SUPORTE'), { period: '2026-11' }),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });
});
