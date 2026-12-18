import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, REPORT_ID, itemRecord, buildSession, FROZEN_NOW } from './billing-test-data';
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

const ENABLED_THIS_MONTH = '22222222-2222-4222-8222-222222222222';
const ENABLED_LAST_MONTH = '33333333-3333-4333-8333-333333333333';
const ENABLED_TWO_MONTHS_AGO = '44444444-4444-4444-8444-444444444444';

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

describe('generateClosingReport (ciclos da licença do integrador)', () => {
  it('omite a 1ª, cobra 2ª pro-rata e 3ª cheia no fechamento', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1', settlementDay: 10 });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      {
        id: ACCOUNT_ID,
        name: 'Conta Alpha',
        dueDay: 25,
        items: [
          { ...itemRecord, id: ENABLED_THIS_MONTH, enabledAt: new Date('2026-11-05T12:00:00.000Z') },
          { ...itemRecord, id: ENABLED_LAST_MONTH, enabledAt: new Date('2026-10-10T12:00:00.000Z') },
          { ...itemRecord, id: ENABLED_TWO_MONTHS_AGO, enabledAt: new Date('2026-09-01T12:00:00.000Z') },
        ],
      },
    ]);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.closingReport.create.mockResolvedValue({ id: REPORT_ID });

    const result = await generateClosingReport(buildSession('SUPORTE'), input);

    expect(result.id).toBe(REPORT_ID);
    expect(harness.tx.closingReport.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        totalAmount: 148.39,
        lines: {
          create: [
            expect.objectContaining({ type: 'LICENSE', contractItemId: ENABLED_LAST_MONTH, amount: 48.39, licenseCycle: 2 }),
            expect.objectContaining({ type: 'LICENSE', contractItemId: ENABLED_TWO_MONTHS_AGO, amount: 100, licenseCycle: 3 }),
          ],
        },
      }),
      include: { lines: true },
    });
  });
});
