import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './billing-test-harness';
import { buildSession } from './billing-test-data';
import { generateFirstBoleto } from './first-boleto-generation-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
});

describe('generateFirstBoleto RBAC e validação Zod', () => {
  it.each(['SUPORTE', 'GESTOR'] as const)(
    'rejeita papel %s fora do Integrador com FORBIDDEN',
    async (role) => {
      await expect(
        generateFirstBoleto(buildSession(role), {
          consumerAccountId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        }),
      ).rejects.toMatchObject({ code: 'FORBIDDEN' });
      expect(harness.permissions).toEqual([]);
    },
  );

  it('rejeita consumerAccountId não-UUID com VALIDATION_ERROR antes de abrir transação', async () => {
    await expect(
      generateFirstBoleto(buildSession(), { consumerAccountId: 'invalido' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(harness.permissions).toEqual([]);
  });
});
