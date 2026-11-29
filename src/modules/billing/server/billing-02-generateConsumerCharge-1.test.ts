import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, faturableAccount, buildSession, FROZEN_NOW } from './billing-test-data';
import { generateConsumerCharge } from './consumer-charge-generation-service';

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

describe('generateConsumerCharge (Cobrança ao consumidor) (parte 1)', () => {
  it('emite a 1ª cobrança integral com taxa Asaas e audita', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(faturableAccount);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.organization.findUnique.mockResolvedValue({
      paymentFlow: 'DIRETO',
      managerId: 'manager-1',
    });
    harness.tx.charge.create.mockResolvedValue({ id: CHARGE_ID });

    const result = await generateConsumerCharge(buildSession(), {
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });

    expect(result.id).toBe(CHARGE_ID);
    expect(harness.tx.charge.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-1',
        managerId: 'manager-1',
        consumerAccountId: ACCOUNT_ID,
        period: '2026-12',
        channel: 'ASAAS',
        status: 'EMITIDA',
        totalAmount: 102,
        asaasChargeId: expect.stringMatching(/^asaas_sim_/),
        items: {
          create: [
            expect.objectContaining({ type: 'SERVICO', amount: 100 }),
            expect.objectContaining({ type: 'FEE', amount: 2 }),
          ],
        },
      }),
      include: { items: true },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'GENERATE_CONSUMER_CHARGE',
        after: expect.objectContaining({ sequence: 1, factor: 1, total: 102 }),
      }),
    });
  });

  it('usa canal próprio sem taxa quando o fluxo é VIA_INTEGRADOR', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(faturableAccount);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.organization.findUnique.mockResolvedValue({
      paymentFlow: 'VIA_INTEGRADOR',
      managerId: 'manager-1',
    });
    harness.tx.charge.create.mockResolvedValue({ id: CHARGE_ID });

    await generateConsumerCharge(buildSession(), {
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });

    expect(harness.tx.charge.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        channel: 'OWN',
        totalAmount: 100,
        asaasChargeId: null,
        items: { create: [expect.objectContaining({ type: 'SERVICO', amount: 100 })] },
      }),
      include: { items: true },
    });
  });

  it('recusa período já cobrado na conta', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(faturableAccount);
    harness.tx.charge.findMany.mockResolvedValue([
      { id: CHARGE_ID, period: '2026-12', paidAt: null, status: 'EMITIDA' },
    ]);

    await expect(
      generateConsumerCharge(buildSession(), { consumerAccountId: ACCOUNT_ID, period: '2026-12' }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Já existe cobrança para o período 2026-12 nesta conta.',
    });
    expect(harness.tx.charge.create).not.toHaveBeenCalled();
  });

  it('recusa conta sem ativos ligados', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({ ...faturableAccount, items: [] });

    await expect(
      generateConsumerCharge(buildSession(), { consumerAccountId: ACCOUNT_ID, period: '2026-12' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Nenhum ativo ligado nesta conta: nada a faturar.',
    });
  });
});
