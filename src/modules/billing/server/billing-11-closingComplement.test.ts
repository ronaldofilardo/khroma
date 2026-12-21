import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, REPORT_ID, buildSession } from './billing-test-data';
import { emitComplementCharge } from './closing-complement-service';

const CHARGE_ID = '11111111-1111-4111-8111-111111111111';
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
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('emitComplementCharge', () => {
  it('emite cobrança complementar de contestações confirmadas e marca chargedAt', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'int-1',
      status: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.closingReportDispute.findMany
      .mockResolvedValueOnce([
        { id: 'disp-1', line: { amount: 50 } },
        { id: 'disp-2', line: { amount: 25.5 } },
      ])
      .mockResolvedValueOnce([]);
    harness.tx.closingReportDispute.updateMany.mockResolvedValue({ count: 2 });
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.closingComplementCharge.create.mockResolvedValue({ id: CHARGE_ID, amount: 75.5 });

    const charge = await emitComplementCharge(buildSession('SUPORTE'), { reportId: REPORT_ID });

    expect(charge.id).toBe(CHARGE_ID);
    expect(harness.tx.closingComplementCharge.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ reportId: REPORT_ID, amount: 75.5 }),
    });
    expect(harness.tx.closingReportDispute.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['disp-1', 'disp-2'] },
        status: 'CONFIRMADA',
        chargedAt: null,
        complementChargeId: null,
      },
      data: { complementChargeId: CHARGE_ID, chargedAt: FROZEN_NOW },
    });
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID },
      data: { heldAmount: 0 },
    });
  });

  it('impede dupla cobrança quando não há pendentes e recusa relatório ainda GERADO', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'int-1',
      status: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.closingReportDispute.findMany.mockResolvedValue([]);

    await expect(
      emitComplementCharge(buildSession('SUPORTE'), { reportId: REPORT_ID }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'int-1',
      status: 'GERADO',
    });

    await expect(
      emitComplementCharge(buildSession('SUPORTE'), { reportId: REPORT_ID }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
