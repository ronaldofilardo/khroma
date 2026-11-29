import { beforeEach, describe, expect, it } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { createContractItem } from './contract-item-create-service';

beforeEach(resetContractsHarness);

describe("Ativos do Integrador: entrada e autorização", () => {
it('recusa conta de consumidor inexistente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(null);

    await expect(createContractItem(data.buildSession(), data.validInput)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Conta de consumidor não encontrada.',
    });
  });

it('recusa produto inexistente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(createContractItem(data.buildSession(), data.validInput)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Produto não encontrado.',
    });
  });

it('valida a entrada com Zod antes da transação', async () => {
    await expect(
      createContractItem(data.buildSession(), { ...data.validInput, description: 'x' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para ativo.',
      details: { description: ['Descrição do ativo deve ter ao menos 2 caracteres.'] },
    });
    expect(harness.permissions).toEqual([]);
  });

it('recusa papel sem conta:manage', async () => {
    await expect(createContractItem(data.buildSession('FUNCIONARIO'), data.validInput)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(harness.permissions).toEqual([]);
  });

it('recusa vincular serviço a consumidor sem equipamentos instalados', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValue(null);

    await expect(createContractItem(data.buildSession(), data.validInput)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Não é possível vincular serviços a um consumidor sem equipamentos físicos instalados.',
    });
  });
});
