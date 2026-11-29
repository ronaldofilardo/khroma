import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, itemRecord, faturableAccount, buildSession, FROZEN_NOW } from './billing-test-data';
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

describe('generateConsumerCharge (Cobrança ao consumidor) (parte 2)', () => {
  it('recusa item sem preço vigente de licença', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      ...faturableAccount,
      items: [{ ...itemRecord, product: { code: 'SOFT-1', active: true, licensePrices: [] } }],
    });

    await expect(
      generateConsumerCharge(buildSession(), { consumerAccountId: ACCOUNT_ID, period: '2026-12' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'Licença sem preço vigente: SOFT-1. Cadastre o preço no SUPORTE antes de faturar.',
    });
  });

  it('recusa conta de consumidor inexistente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(null);

    await expect(
      generateConsumerCharge(buildSession(), { consumerAccountId: ACCOUNT_ID, period: '2026-12' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Conta de consumidor não encontrada.' });
  });

  it('recusa 2ª cobrança sem quitação da 1ª', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(faturableAccount);
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-old', period: '2026-10', paidAt: null, status: 'EMITIDA' },
    ]);

    await expect(
      generateConsumerCharge(buildSession(), { consumerAccountId: ACCOUNT_ID, period: '2026-12' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'A 2ª cobrança exige a quitação da 1ª: o pró-rata conta os dias a partir do 1º pagamento.',
    });
  });

  it('valida período e conta com Zod antes da transação', async () => {
    await expect(
      generateConsumerCharge(buildSession(), { consumerAccountId: ACCOUNT_ID, period: '2026-13' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para cobrança.',
      details: { period: ['Período inválido: use AAAA-MM (ex.: 2026-11).'] },
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage', async () => {
    await expect(
      generateConsumerCharge(buildSession('COORDENADOR'), {
        consumerAccountId: ACCOUNT_ID,
        period: '2026-12',
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(
      generateConsumerCharge(buildSession('SUPORTE'), {
        consumerAccountId: ACCOUNT_ID,
        period: '2026-12',
      }),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });
});
