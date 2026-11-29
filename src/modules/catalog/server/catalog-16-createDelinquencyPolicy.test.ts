import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './catalog-test-harness';
import { POLICY_ID, FUTURE_VIGENCY, buildSession } from './catalog-test-data';
import { createDelinquencyPolicy } from './delinquency-policy-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('createDelinquencyPolicy (Política de inadimplência)', () => {
  const openPolicy = {
    id: POLICY_ID,
    version: 3,
    validFrom: new Date('2026-01-01T00:00:00.000Z'),
    validTo: null,
  };

  it('cria a primeira versão sem histórico', async () => {
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.delinquencyPolicy.aggregate.mockResolvedValue({ _max: { version: 0 } });
    harness.tx.delinquencyPolicy.create.mockResolvedValue({ id: POLICY_ID, version: 1 });

    const result = await createDelinquencyPolicy(buildSession(), {
      blockAfterDays: '5',
      toleranceDays: '2',
      validFrom: FUTURE_VIGENCY,
    });

    expect(result.version).toBe(1);
    expect(harness.tx.delinquencyPolicy.create).toHaveBeenCalledWith({
      data: {
        version: 1,
        blockAfterDays: 5,
        toleranceDays: 2,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'CREATE_DELINQUENCY_POLICY',
        before: Prisma.JsonNull,
      }),
    });
  });

  it('incrementa a versão e encerra a política vigente', async () => {
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([openPolicy]);
    harness.tx.delinquencyPolicy.aggregate.mockResolvedValue({ _max: { version: 3 } });
    harness.tx.delinquencyPolicy.create.mockResolvedValue({ id: POLICY_ID, version: 4 });

    await createDelinquencyPolicy(buildSession(), {
      blockAfterDays: '7',
      toleranceDays: '3',
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.delinquencyPolicy.update).toHaveBeenCalledWith({
      where: { id: POLICY_ID },
      data: { validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`) },
    });
    expect(harness.tx.delinquencyPolicy.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ version: 4, blockAfterDays: 7 }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        before: expect.objectContaining({ version: 3, validTo: null }),
      }),
    });
  });

  it('recusa vigência que não avança a política vigente', async () => {
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([openPolicy]);

    await expect(
      createDelinquencyPolicy(buildSession(), {
        blockAfterDays: '5',
        toleranceDays: '2',
        validFrom: '2026-01-01',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A nova vigência deve começar depois da vigência atual.',
    });
    expect(harness.tx.delinquencyPolicy.create).not.toHaveBeenCalled();
  });

  it('valida os dias com Zod antes da transação', async () => {
    await expect(
      createDelinquencyPolicy(buildSession(), {
        blockAfterDays: 'abc',
        toleranceDays: '2',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para política de inadimplência.',
      details: { blockAfterDays: ['Informe um número inteiro de dias.'] },
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem config:policy:manage', async () => {
    await expect(
      createDelinquencyPolicy(buildSession('FUNCIONARIO'), {
        blockAfterDays: '5',
        toleranceDays: '2',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});
