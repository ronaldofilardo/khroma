import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, REPORT_ID, itemRecord, buildSession, FROZEN_NOW } from './billing-test-data';
import { generateClosingReport } from './closing-report-generation-service';

const INTEGRATOR_ID = '11111111-1111-4111-8111-111111111111';
const input = { period: '2026-11', integratorOrganizationId: INTEGRATOR_ID };
const deadlines = [
  {
    id: 'cfg-1',
    version: 1,
    contestationDays: 5,
    minDaysBeforeDue: 3,
    validFrom: new Date('2026-11-01T00:00:00.000Z'),
    validTo: null,
  },
];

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

describe('generateClosingReport (fechamento do integrador, gerado pelo SUPORTE)', () => {
  it('gera a primeira versão com corte da contestação e audita', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1', settlementDay: 10 });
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

    const result = await generateClosingReport(buildSession('SUPORTE'), input);

    expect(result.id).toBe(REPORT_ID);
    expect(harness.tx.closingReport.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: INTEGRATOR_ID,
        managerId: 'manager-1',
        period: '2026-11',
        totalAmount: 102,
        status: 'GERADO',
        version: 1,
        cutoffDate: new Date('2026-11-27T12:00:00.000Z'),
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
        after: expect.objectContaining({ integratorOrganizationId: INTEGRATOR_ID, version: 1, total: 102 }),
      }),
    });
  });

  it('recusa ativo sem preço vigente', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1', settlementDay: 10 });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      {
        id: ACCOUNT_ID,
        name: 'Conta Alpha',
        items: [{ ...itemRecord, product: { code: 'SOFT-1', active: true, licensePrices: [] } }],
      },
    ]);

    await expect(generateClosingReport(buildSession('SUPORTE'), input)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'Licença sem preço vigente: SOFT-1. Cadastre o preço no SUPORTE antes de gerar o fechamento.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });

  it('valida o período e o integrador', async () => {
    await expect(
      generateClosingReport(buildSession('SUPORTE'), { ...input, period: '2026-13' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para fechamento.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem closing:generate, antes do escopo', async () => {
    await expect(generateClosingReport(buildSession('INTEGRADOR'), input)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel INTEGRADOR.',
    });
    expect(harness.permissions).toEqual([]);
  });
});
