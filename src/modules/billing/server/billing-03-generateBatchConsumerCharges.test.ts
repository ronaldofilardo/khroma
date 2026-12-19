import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, faturableAccount, buildSession, FROZEN_NOW } from './billing-test-data';
import { generateBatchConsumerCharges } from './consumer-charge-batch-service';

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

describe('generateBatchConsumerCharges (Lote de cobranças)', () => {
  it('gera cobrança para a conta elegível e audita o lote', async () => {
    harness.tx.organization.findUnique.mockResolvedValue({
      paymentFlow: 'DIRETO',
      managerId: 'manager-1',
    });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      { id: ACCOUNT_ID, name: 'Conta Alpha', dueDay: 25 },
    ]);
    harness.tx.charge.findFirst.mockResolvedValue(null);
    harness.tx.consumerAccount.findFirst.mockResolvedValue(faturableAccount);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.charge.create.mockResolvedValue({ id: CHARGE_ID });

    const result = await generateBatchConsumerCharges(buildSession(), { period: '2026-12' });

    expect(result.generatedCount).toBe(1);
    expect(result.skippedCount).toBe(0);
    expect(result.totalAmount).toBe(102);
    expect(harness.tx.charge.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        items: {
          create: expect.arrayContaining([
            expect.objectContaining({
              type: 'SERVICO',
              contractItemLinks: {
                create: [{ organizationId: 'org-1', contractItemId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' }],
              },
            }),
          ]),
        },
      }),
    });
    expect(harness.tx.consumerAccount.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          items: expect.objectContaining({
            where: expect.objectContaining({
              OR: expect.arrayContaining([
                expect.objectContaining({ activationStatus: { notIn: ['AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO'] } }),
              ]),
            }),
          }),
        }),
      }),
    );
    expect(result.generated).toEqual([
      { id: CHARGE_ID, accountName: 'Conta Alpha', totalAmount: 102 },
    ]);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'GENERATE_BATCH_CONSUMER_CHARGES',
        after: expect.objectContaining({ generatedCount: 1, skippedCount: 0 }),
      }),
    });
  });

  it('pula conta que já tem cobrança ativa no período', async () => {
    harness.tx.organization.findUnique.mockResolvedValue({
      paymentFlow: 'DIRETO',
      managerId: 'manager-1',
    });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      { id: ACCOUNT_ID, name: 'Conta Alpha', dueDay: 25 },
    ]);
    harness.tx.charge.findFirst.mockResolvedValue({ id: 'charge-existing' });

    const result = await generateBatchConsumerCharges(buildSession(), { period: '2026-12' });

    expect(result.generatedCount).toBe(0);
    expect(result.skipped).toEqual([
      { accountName: 'Conta Alpha', reason: 'Já possui cobrança ativa neste período' },
    ]);
    expect(harness.tx.charge.create).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('pula conta inexistente registrando o motivo', async () => {
    harness.tx.organization.findUnique.mockResolvedValue({
      paymentFlow: 'DIRETO',
      managerId: 'manager-1',
    });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      { id: ACCOUNT_ID, name: 'Conta Alpha', dueDay: 25 },
    ]);
    harness.tx.charge.findFirst.mockResolvedValue(null);
    harness.tx.consumerAccount.findFirst.mockResolvedValue(null);

    const result = await generateBatchConsumerCharges(buildSession(), { period: '2026-12' });

    expect(result.generatedCount).toBe(0);
    expect(result.skipped).toEqual([
      { accountName: 'Conta Alpha', reason: 'Conta de consumidor não encontrada.' },
    ]);
  });

  it('valida o período do lote', async () => {
    await expect(
      generateBatchConsumerCharges(buildSession(), { period: '2026-13' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Período inválido para lote.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(
      generateBatchConsumerCharges(buildSession('SUPORTE'), { period: '2026-12' }),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });
});
