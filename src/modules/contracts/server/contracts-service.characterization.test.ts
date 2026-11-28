import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';
import { createContractItem, deleteContractItem } from './contracts-service';

/**
 * Baseline de caracterização de createContractItem e deleteContractItem (STE-DEV R-15).
 * Antes da extração de complexidade, o comportamento fica registrado aqui.
 */

type ModelMock = {
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  createMany: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  updateMany: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  deleteMany: ReturnType<typeof vi.fn>;
  aggregate: ReturnType<typeof vi.fn>;
};

type FakeTx = {
  $queryRaw: ReturnType<typeof vi.fn>;
  consumerAccount: ModelMock;
  product: ModelMock;
  contractItem: ModelMock;
  auditLog: ModelMock;
  productServiceLink: ModelMock;
  equipmentInventory: ModelMock;
};

const harness = vi.hoisted(() => {
  const createModel = () => ({
    findMany: vi.fn().mockResolvedValue([]),
    findUnique: vi.fn().mockResolvedValue(null),
    findFirst: vi.fn().mockResolvedValue(null),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    aggregate: vi.fn(),
  });
  const createTx = () => ({
    $queryRaw: vi.fn(),
    consumerAccount: createModel(),
    product: createModel(),
    contractItem: createModel(),
    auditLog: createModel(),
    productServiceLink: createModel(),
    equipmentInventory: createModel(),
  });
  return { createTx, tx: createTx() as FakeTx, permissions: [] as string[] };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    (
      session: unknown,
      permission: string,
      callback: (tx: unknown, session: unknown) => Promise<unknown>,
    ) => {
      harness.permissions.push(permission);
      return callback(harness.tx, session);
    },
  ),
  executeSystemTransaction: vi.fn(),
  executeAuthTransaction: vi.fn(),
  executeOperatorTransaction: vi.fn(),
  newCorrelationId: vi.fn(() => 'correlation-fixed'),
}));

const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const PRODUCT_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SERVICE_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ASSET_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

const accountRecord = { id: ACCOUNT_ID, name: 'Conta Alpha' };

const serviceProduct = {
  id: PRODUCT_ID,
  code: 'SOFT-1',
  name: 'Software Alpha',
  isHardware: false,
  active: true,
  licensePrices: [
    { validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 100 },
  ],
};

const hardwareProduct = {
  ...serviceProduct,
  id: PRODUCT_ID,
  code: 'HW-9',
  name: 'Roteador X',
  isHardware: true,
};

const assetRecord = {
  id: ASSET_ID,
  description: 'Escritório — Roteador X',
  serialNumber: 'SN-001',
  status: 'LIGADO',
};

function buildSession(role: UserRole = 'INTEGRADOR'): Session {
  return {
    sessionId: 'session-test',
    userId: 'actor-1',
    organizationId: 'org-1',
    role,
    scope: scopeFromRole(role),
    email: 'teste@khroma.app',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  };
}

const validInput = {
  consumerAccountId: ACCOUNT_ID,
  productId: PRODUCT_ID,
  description: 'Escritório — Roteador X',
};

beforeEach(() => {
  harness.tx = harness.createTx() as FakeTx;
  harness.permissions.length = 0;
});

describe('createContractItem (Ativos do Integrador)', () => {
  it('cria ativo DESLIGADO por padrão e audita', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });
    harness.tx.contractItem.create.mockResolvedValue({ ...assetRecord, status: 'DESLIGADO' });

    const result = await createContractItem(buildSession(), validInput);

    expect(result.status).toBe('DESLIGADO');
    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-1',
        consumerAccountId: ACCOUNT_ID,
        productId: PRODUCT_ID,
        serialNumber: null,
        status: 'DESLIGADO',
        enabledAt: null,
      }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_CONTRACT_ASSET', entityType: 'ContractItem' }),
    });
    expect(harness.permissions).toEqual(['conta:manage']);
  });

  it('habilita ativo quando há preço vigente e status LIGADO', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });
    harness.tx.contractItem.create.mockResolvedValue(assetRecord);

    await createContractItem(buildSession(), { ...validInput, status: 'LIGADO' });

    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'LIGADO',
        enabledAt: expect.any(Date),
        disabledAt: null,
      }),
    });
  });

  it('recusa habilitação sem preço de licença vigente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue({
      ...serviceProduct,
      licensePrices: [],
    });
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });

    await expect(
      createContractItem(buildSession(), { ...validInput, status: 'LIGADO' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('não possui preço de licença vigente'),
    });
    expect(harness.tx.contractItem.create).not.toHaveBeenCalled();
  });

  it('exige número de série em equipamento físico', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(hardwareProduct);

    await expect(createContractItem(buildSession(), validInput)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'O Número de Série (S/N) é obrigatório para equipamentos físicos.',
      details: { serialNumber: ['Informe o Número de Série (S/N) do equipamento.'] },
    });
  });

  it('recusa número de série já ativo em outro cliente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(hardwareProduct);
    harness.tx.contractItem.findFirst.mockResolvedValue({
      consumerAccount: { name: 'Cliente Beta' },
      product: { name: 'Roteador X' },
    });

    await expect(
      createContractItem(buildSession(), { ...validInput, serialNumber: 'SN-001' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'O Número de Série (S/N) "SN-001" já está ativo no cliente "Cliente Beta" (Roteador X).',
      details: { serialNumber: ['Número de série duplicado já em uso por outro cliente.'] },
    });
    expect(harness.tx.contractItem.create).not.toHaveBeenCalled();
  });

  it('cria serviços vinculados como filhos do ativo', async () => {
    const linkedService = {
      id: SERVICE_ID,
      code: 'SRV-1',
      name: 'Suporte Remoto',
      licensePrices: [
        { validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 50 },
      ],
    };
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });
    harness.tx.product.findFirst
      .mockResolvedValueOnce(serviceProduct)
      .mockResolvedValueOnce(linkedService);
    harness.tx.contractItem.create
      .mockResolvedValueOnce(assetRecord)
      .mockResolvedValueOnce({ id: 'child-1', status: 'DESLIGADO' });

    await createContractItem(buildSession(), {
      ...validInput,
      serviceIds: [SERVICE_ID],
    });

    expect(harness.tx.contractItem.create).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({
        parentItemId: ASSET_ID,
        productId: SERVICE_ID,
        status: 'DESLIGADO',
      }),
    });
  });

  it('permite vincular serviço diretamente a equipamento pai existente (Khroma ou Não-Khroma)', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(serviceProduct);
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: PARENT_EQUIPMENT_ID,
        productId: 'parent-hardware-id',
        product: { isHardware: true },
      })
      .mockResolvedValueOnce(null);
    harness.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });
    harness.tx.contractItem.create.mockResolvedValue({ id: 'srv-item-1', parentItemId: PARENT_EQUIPMENT_ID });

    await createContractItem(buildSession(), {
      ...validInput,
      productId: SERVICE_ID,
      parentItemId: PARENT_EQUIPMENT_ID,
    });

    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        parentItemId: PARENT_EQUIPMENT_ID,
        productId: serviceProduct.id,
      }),
    });
  });

  it('recusa serviços adicionais que não constam no cardápio homologado do hardware', async () => {
    const HOMOLOGADO_ID = '11111111-1111-4111-8111-111111111111';
    const DESCONHECIDO_ID = '22222222-2222-4222-8222-222222222222';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue({ ...serviceProduct, isHardware: true });
    harness.tx.contractItem.findFirst.mockResolvedValue(null);
    harness.tx.equipmentInventory.findUnique.mockResolvedValue(null);
    harness.tx.productServiceLink.findMany.mockResolvedValue([{ serviceId: HOMOLOGADO_ID }]);

    await expect(
      createContractItem(buildSession(), {
        ...validInput,
        serialNumber: 'SN-12345',
        serviceIds: [DESCONHECIDO_ID],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('não pertencem ao cardápio homologado'),
    });
  });

  it('recusa serviço acoplado a equipamento pai quando não homologado no cardápio', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    const PARENT_HARDWARE_ID = '88888888-8888-4888-8888-888888888888';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({
      id: PARENT_EQUIPMENT_ID,
      productId: PARENT_HARDWARE_ID,
      product: { isHardware: true },
    });
    harness.tx.productServiceLink.findFirst.mockResolvedValue(null);

    await expect(
      createContractItem(buildSession(), {
        ...validInput,
        productId: SERVICE_ID,
        parentItemId: PARENT_EQUIPMENT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('não está homologado no cardápio do equipamento pai'),
    });
  });

  it('recusa serviço já associado ao mesmo equipamento (duplicidade)', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    const PARENT_HARDWARE_ID = '88888888-8888-4888-8888-888888888888';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(serviceProduct);
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: PARENT_EQUIPMENT_ID,
        productId: PARENT_HARDWARE_ID,
        product: { isHardware: true },
      })
      .mockResolvedValueOnce({ id: 'existing-child-item-id' });
    harness.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });

    await expect(
      createContractItem(buildSession(), {
        ...validInput,
        productId: SERVICE_ID,
        parentItemId: PARENT_EQUIPMENT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('já está associado a este equipamento'),
    });
  });

  it('recusa vínculo a equipamento pai inexistente na conta', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValue(null);

    await expect(
      createContractItem(buildSession(), {
        ...validInput,
        productId: SERVICE_ID,
        parentItemId: PARENT_EQUIPMENT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Equipamento pai selecionado não encontrado nesta conta.',
    });
  });

  it('recusa conta de consumidor inexistente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(null);

    await expect(createContractItem(buildSession(), validInput)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Conta de consumidor não encontrada.',
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(createContractItem(buildSession(), validInput)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Produto não encontrado.',
    });
  });

  it('valida a entrada com Zod antes da transação', async () => {
    await expect(
      createContractItem(buildSession(), { ...validInput, description: 'x' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para ativo.',
      details: { description: ['Descrição do ativo deve ter ao menos 2 caracteres.'] },
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem conta:manage', async () => {
    await expect(createContractItem(buildSession('FUNCIONARIO'), validInput)).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa vincular serviço a consumidor sem equipamentos instalados', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValue(null);

    await expect(createContractItem(buildSession(), validInput)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Não é possível vincular serviços a um consumidor sem equipamentos físicos instalados.',
    });
  });
});

describe('deleteContractItem (Remoção e Devolução ao Estoque)', () => {
  it('devolve equipamento ao estoque consignado do integrador ao remover ativo', async () => {
    const ASSET_TO_DELETE_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: ASSET_TO_DELETE_ID,
        consumerAccountId: ACCOUNT_ID,
        organizationId: 'org-1',
        productId: PRODUCT_ID,
        serialNumber: 'SN-TESTE-999',
        status: 'LIGADO',
        description: 'Totem de Entrada',
        product: { code: 'TOT01', name: 'Totem com camera' },
        consumerAccount: { id: ACCOUNT_ID, name: 'Condomínio Village' },
        childServices: [],
        replacedFromItem: null,
        replacedByItemId: null,
      })
      .mockResolvedValueOnce(null);

    const result = await deleteContractItem(buildSession(), { itemId: ASSET_TO_DELETE_ID });

    expect(result.id).toBe(ASSET_TO_DELETE_ID);
    expect(harness.tx.contractItem.delete).toHaveBeenCalledWith({
      where: { id: ASSET_TO_DELETE_ID },
    });
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: {
        serialNumber: 'SN-TESTE-999',
        assignedOrgId: 'org-1',
      },
      data: {
        status: 'CONSIGNADO_INTEGRADOR',
        currentConsumerAccountId: null,
        installedAt: null,
      },
    });
  });
});
