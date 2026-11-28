import { Prisma } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';
import { listCatalog } from './catalog-read';
import { createDelinquencyPolicy } from './delinquency-policy-service';
import { createLicensePrice } from './license-price-service';
import {
  approveParticipation,
  createParticipation,
  updateParticipation,
} from './participation-service';
import { createProductLink, endProductLink } from './product-link-service';
import {
  createFullProduct,
  updateFullProduct,
} from './product-full-service';
import { createProduct, updateProduct } from './product-service';
import { createCompany, updateCompany } from './company-service';

/**
 * Baseline de caracterização do catálogo (STE-DEV R-15).
 * Captura o comportamento atual antes da decomposição por sub-domínio.
 * Sem banco: transação substituída por tx falso tipado.
 */

type ModelMock = {
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  createMany: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  deleteMany: ReturnType<typeof vi.fn>;
  aggregate: ReturnType<typeof vi.fn>;
};

type FakeTx = {
  product: ModelMock;
  responsibleCompany: ModelMock;
  productCompanyLink: ModelMock;
  licensePrice: ModelMock;
  productParticipation: ModelMock;
  delinquencyPolicy: ModelMock;
  productServiceLink: ModelMock;
  auditLog: ModelMock;
};

const harness = vi.hoisted(() => {
  const createModel = () => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn(),
    aggregate: vi.fn(),
  });
  const createTx = () => ({
    product: createModel(),
    responsibleCompany: createModel(),
    productCompanyLink: createModel(),
    licensePrice: createModel(),
    productParticipation: createModel(),
    delinquencyPolicy: createModel(),
    productServiceLink: createModel(),
    auditLog: createModel(),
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

const PRODUCT_ID = '11111111-1111-4111-8111-111111111111';
const COMPANY_ID = '22222222-2222-4222-8222-222222222222';
const LINK_ID = '33333333-3333-4333-8333-333333333333';
const PARTICIPATION_ID = '44444444-4444-4444-8444-444444444444';
const POLICY_ID = '55555555-5555-4555-8555-555555555555';
const OTHER_COMPANY_ID = '66666666-6666-4666-8666-666666666666';
const SERVICE_ID = '77777777-7777-4777-8777-777777777777';

const VALID_CNPJ = '11.222.333/0001-81';
const OPENED_AT = new Date('2026-06-01T00:00:00.000Z');
const FUTURE_VIGENCY = '2026-12-01';

const productRecord = {
  id: PRODUCT_ID,
  code: 'SOFT-1',
  name: 'Software Alpha',
  description: null,
  isHardware: false,
  hasComodato: false,
  comodatoMonths: null,
  active: true,
  deletedAt: null,
};

const companyRecord = {
  id: COMPANY_ID,
  name: 'Empresa Responsável SA',
  active: true,
  deletedAt: null,
};

function buildSession(role: UserRole = 'SUPORTE'): Session {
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

function uniqueConstraintError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed.', {
    code: 'P2002',
    clientVersion: '6.16.0',
  });
}

beforeEach(() => {
  harness.tx = harness.createTx() as FakeTx;
  harness.permissions.length = 0;
});

describe('listCatalog (Leitura)', () => {
  it('lê as seis coleções com permissão config:read', async () => {
    harness.tx.product.findMany.mockResolvedValue([]);
    harness.tx.responsibleCompany.findMany.mockResolvedValue([]);
    harness.tx.productCompanyLink.findMany.mockResolvedValue([]);
    harness.tx.licensePrice.findMany.mockResolvedValue([]);
    harness.tx.productParticipation.findMany.mockResolvedValue([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);

    const result = await listCatalog(buildSession());

    expect(result).toEqual({
      products: [],
      companies: [],
      links: [],
      prices: [],
      participations: [],
      policies: [],
    });
    expect(harness.permissions).toEqual(['config:read']);
  });

  it('filtra produtos excluídos na leitura (soft delete)', async () => {
    harness.tx.product.findMany.mockResolvedValue([]);
    harness.tx.responsibleCompany.findMany.mockResolvedValue([]);
    harness.tx.productCompanyLink.findMany.mockResolvedValue([]);
    harness.tx.licensePrice.findMany.mockResolvedValue([]);
    harness.tx.productParticipation.findMany.mockResolvedValue([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);

    await listCatalog(buildSession());

    expect(harness.tx.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { deletedAt: null } }),
    );
    expect(harness.tx.responsibleCompany.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { deletedAt: null } }),
    );
  });
});

describe('createProduct (Produtos)', () => {
  it('cria produto com código em maiúsculas e audita', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue({ ...productRecord, code: 'SOFT-1' });

    const result = await createProduct(buildSession(), { code: 'soft-1', name: 'Software Alpha' });

    expect(result.code).toBe('SOFT-1');
    expect(harness.tx.product.create).toHaveBeenCalledWith({
      data: {
        code: 'SOFT-1',
        name: 'Software Alpha',
        description: null,
        isHardware: false,
        hasComodato: false,
        comodatoMonths: null,
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'CREATE_PRODUCT',
        entityType: 'Product',
        entityId: PRODUCT_ID,
        actorId: 'actor-1',
        organizationId: 'org-1',
        after: expect.objectContaining({ code: 'SOFT-1', active: true }),
      }),
    });
  });

  it('recusa código já cadastrado', async () => {
    harness.tx.product.findUnique.mockResolvedValue({ id: PRODUCT_ID });

    await expect(
      createProduct(buildSession(), { code: 'SOFT-1', name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'Código de produto já cadastrado.' });
    expect(harness.tx.product.create).not.toHaveBeenCalled();
  });

  it('valida entrada com Zod antes da transação', async () => {
    await expect(createProduct(buildSession(), { code: 'a', name: 'Software Alpha' })).rejects
      .toMatchObject({
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos para produto.',
        details: { code: ['Código deve ter ao menos 2 caracteres.'] },
      });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem config:product:manage', async () => {
    await expect(
      createProduct(buildSession('GESTOR'), { code: 'SOFT-1', name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('updateProduct (Produtos)', () => {
  it('mescla campos ausentes com os valores atuais e audita antes/depois', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue({ ...productRecord, name: 'Novo Nome' });

    const result = await updateProduct(buildSession(), { productId: PRODUCT_ID });

    expect(result.name).toBe('Novo Nome');
    expect(harness.tx.product.update).toHaveBeenCalledWith({
      where: { id: PRODUCT_ID },
      data: expect.objectContaining({ name: 'Software Alpha', active: true }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'UPDATE_PRODUCT',
        before: expect.objectContaining({ name: 'Software Alpha' }),
        after: expect.objectContaining({ name: 'Novo Nome' }),
      }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);

    await expect(updateProduct(buildSession(), { productId: PRODUCT_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Produto não encontrado.',
    });
  });

  it('recusa produto excluído por soft delete', async () => {
    harness.tx.product.findUnique.mockResolvedValue({
      ...productRecord,
      deletedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    await expect(updateProduct(buildSession(), { productId: PRODUCT_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Produto não encontrado.',
    });
  });

  it('valida productId com UUID', async () => {
    await expect(updateProduct(buildSession(), { productId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para produto.',
      details: { productId: ['ID de produto inválido.'] },
    });
  });
});

describe('updateFullProduct (Produtos compostos)', () => {
  it('cria preço vigente quando o valor muda', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);
    harness.tx.licensePrice.findFirst.mockResolvedValue(null);

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      priceAmount: '100,00',
    });

    expect(harness.tx.licensePrice.create).toHaveBeenCalledWith({
      data: { productId: PRODUCT_ID, amount: 100, validFrom: expect.any(Date) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'UPDATE_FULL_PRODUCT',
        after: expect.objectContaining({ priceAmount: 100 }),
      }),
    });
  });

  it('não reabre janela de preço quando o valor não muda', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);
    harness.tx.licensePrice.findFirst.mockResolvedValue({
      id: 'price-1',
      amount: 100,
      validFrom: OPENED_AT,
      validTo: null,
    });

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      priceAmount: '100,00',
    });

    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
    expect(harness.tx.licensePrice.update).not.toHaveBeenCalled();
  });

  it('encerra vínculo aberto quando companyId é null', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      companyId: OTHER_COMPANY_ID,
      validFrom: OPENED_AT,
      validTo: null,
      repassAmount: 0,
    });

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      companyId: null,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
    expect(harness.tx.productCompanyLink.create).not.toHaveBeenCalled();
  });

  it('limpa serviços associados quando a lista é vazia', async () => {
    harness.tx.product.findUnique.mockResolvedValue(productRecord);
    harness.tx.product.update.mockResolvedValue(productRecord);

    await updateFullProduct(buildSession(), {
      productId: PRODUCT_ID,
      name: 'Software Alpha',
      associatedServiceIds: [],
    });

    expect(harness.tx.productServiceLink.deleteMany).toHaveBeenCalledWith({
      where: { hardwareId: PRODUCT_ID },
    });
    expect(harness.tx.productServiceLink.createMany).not.toHaveBeenCalled();
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);

    await expect(
      updateFullProduct(buildSession(), { productId: PRODUCT_ID, name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });
});

describe('createFullProduct (Produtos compostos)', () => {
  it('cria apenas o produto quando não há preço, empresa ou participação', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue(productRecord);

    await createFullProduct(buildSession(), { code: 'soft-1', name: 'Software Alpha' });

    expect(harness.tx.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ code: 'SOFT-1' }),
    });
    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
    expect(harness.tx.productCompanyLink.create).not.toHaveBeenCalled();
    expect(harness.tx.productParticipation.create).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_FULL_PRODUCT' }),
    });
  });

  it('anexa preço, vínculo e participação com percentual calculado', async () => {
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue(productRecord);

    await createFullProduct(buildSession(), {
      code: 'soft-1',
      name: 'Software Alpha',
      priceAmount: '100,00',
      priceValidFrom: FUTURE_VIGENCY,
      companyId: COMPANY_ID,
      repassAmount: '10,00',
      linkValidFrom: FUTURE_VIGENCY,
      participationActor: 'SPE',
      participationRole: 'Fornecedor SPE',
      shareAmount: '20,00',
      participationValidFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.licensePrice.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        amount: 100,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        repassAmount: 10,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.productParticipation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sharePercent: 20, status: 'APROVADA', role: 'Fornecedor SPE' }),
    });
  });

  it('recusa código já cadastrado', async () => {
    harness.tx.product.findUnique.mockResolvedValue({ id: PRODUCT_ID });

    await expect(
      createFullProduct(buildSession(), { code: 'SOFT-1', name: 'Software Alpha' }),
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'Código de produto já cadastrado.' });
  });

  it('valida entrada com Zod', async () => {
    await expect(createFullProduct(buildSession(), { code: 'a', name: 'X' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para produto.',
    });
  });
});

describe('createCompany (Empresas SPE)', () => {
  it('cria empresa com documento criptografado e hash de duplicidade', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);

    const result = await createCompany(buildSession(), {
      name: 'Empresa Responsável SA',
      document: VALID_CNPJ,
    });

    expect(result.id).toBe(COMPANY_ID);
    expect(harness.tx.responsibleCompany.create).toHaveBeenCalledWith({
      data: {
        name: 'Empresa Responsável SA',
        documentEncrypted: expect.any(String),
        documentHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_COMPANY', entityType: 'ResponsibleCompany' }),
    });
  });

  it('recusa CNPJ já cadastrado', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue({ id: COMPANY_ID });

    await expect(
      createCompany(buildSession(), { name: 'Empresa SA', document: VALID_CNPJ }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'CNPJ já cadastrado para outra empresa responsável.',
    });
  });

  it('traduz constraint única do banco em conflito', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockRejectedValue(uniqueConstraintError());

    await expect(
      createCompany(buildSession(), { name: 'Empresa SA', document: VALID_CNPJ }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'CNPJ já cadastrado para outra empresa responsável.',
    });
  });

  it('valida CNPJ com dígitos verificadores', async () => {
    await expect(
      createCompany(buildSession(), { name: 'Empresa SA', document: '11.222.333/0001-82' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para empresa responsável.',
      details: { document: ['CNPJ inválido: dígitos verificadores não conferem.'] },
    });
  });

});

describe('createCompany — produto inline', () => {
  it('exige código e nome quando createNewProduct é verdadeiro', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);

    await expect(
      createCompany(buildSession(), {
        name: 'Empresa SA',
        document: VALID_CNPJ,
        createNewProduct: true,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Código e nome do produto são obrigatórios para novo produto.',
      details: { productCode: ['Código do produto é obrigatório.'] },
    });
  });

  it('cria produto inline, vínculo e repasses quando informados', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.product.findUnique.mockResolvedValue(null);
    harness.tx.product.create.mockResolvedValue(productRecord);
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: 'link-inline' });

    await createCompany(buildSession(), {
      name: 'Empresa SA',
      document: VALID_CNPJ,
      createNewProduct: true,
      productCode: 'HW-9',
      productName: 'Hardware Novo',
      priceAmount: '100,00',
      repassAmount: '10,00',
      speShareAmount: '20,00',
      gestorRepassAmount: '30,00',
    });

    expect(harness.tx.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ code: 'HW-9', name: 'Hardware Novo' }),
    });
    expect(harness.tx.licensePrice.create).toHaveBeenCalledTimes(1);
    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledTimes(1);
    expect(harness.tx.productParticipation.create).toHaveBeenCalledTimes(2);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_PRODUCT_WITH_COMPANY' }),
    });
  });

  it('recusa código de produto inline já existente', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.product.findUnique.mockResolvedValue({ id: SERVICE_ID });

    await expect(
      createCompany(buildSession(), {
        name: 'Empresa SA',
        document: VALID_CNPJ,
        createNewProduct: true,
        productCode: 'HW-9',
        productName: 'Hardware Novo',
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'Código de produto já cadastrado.' });
  });
});

describe('createCompany — vínculo com produto existente', () => {
  it('vincula quando não há fornecedor vigente', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue(null);
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: LINK_ID });

    await createCompany(buildSession(), {
      name: 'Empresa SA',
      document: VALID_CNPJ,
      productId: PRODUCT_ID,
      repassAmount: '10,00',
    });

    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ productId: PRODUCT_ID, companyId: COMPANY_ID, repassAmount: 10 }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'LINK_PRODUCT_COMPANY_ON_CREATE' }),
    });
  });

  it('exige confirmação ao substituir fornecedor vigente', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      companyId: OTHER_COMPANY_ID,
      validFrom: OPENED_AT,
      validTo: null,
      product: { name: 'Software Alpha' },
      company: { name: 'Fornecedor Antigo SA' },
    });

    await expect(
      createCompany(buildSession(), {
        name: 'Empresa SA',
        document: VALID_CNPJ,
        productId: PRODUCT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'O produto Software Alpha já possui a empresa Fornecedor Antigo SA como fornecedora vigente. Confirme a substituição e encerramento da vigência anterior para prosseguir.',
      details: {
        confirmReplacement: ['Confirmação de substituição do fornecedor anterior é obrigatória.'],
      },
    });
    expect(harness.tx.productCompanyLink.create).not.toHaveBeenCalled();
  });

  it('encerra a vigência anterior e audita ao confirmar substituição', async () => {
    harness.tx.responsibleCompany.findUnique.mockResolvedValue(null);
    harness.tx.responsibleCompany.create.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      companyId: OTHER_COMPANY_ID,
      validFrom: OPENED_AT,
      validTo: null,
      product: { name: 'Software Alpha' },
      company: { name: 'Fornecedor Antigo SA' },
    });
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: 'link-new' });

    await createCompany(buildSession(), {
      name: 'Empresa SA',
      document: VALID_CNPJ,
      productId: PRODUCT_ID,
      confirmReplacement: true,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'END_PRODUCT_LINK_REPLACEMENT' }),
    });
  });

  it('recusa papel sem config:company:manage', async () => {
    await expect(
      createCompany(buildSession('INTEGRADOR'), { name: 'Empresa SA', document: VALID_CNPJ }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('updateCompany (Empresas SPE)', () => {
  it('atualiza dados e audita antes/depois', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(companyRecord);
    harness.tx.responsibleCompany.update.mockResolvedValue({
      ...companyRecord,
      name: 'Empresa Renomeada',
    });

    await updateCompany(buildSession(), { companyId: COMPANY_ID, name: 'Empresa Renomeada' });

    expect(harness.tx.responsibleCompany.update).toHaveBeenCalledWith({
      where: { id: COMPANY_ID },
      data: { name: 'Empresa Renomeada', active: true },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'UPDATE_COMPANY',
        before: expect.objectContaining({ name: 'Empresa Responsável SA' }),
        after: expect.objectContaining({ name: 'Empresa Renomeada' }),
      }),
    });
  });

  it('recusa empresa inexistente ou excluída', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(null);

    await expect(
      updateCompany(buildSession(), { companyId: COMPANY_ID, name: 'Empresa Renomeada' }),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Empresa responsável não encontrada.',
    });
  });

  it('encerra vínculo ao desvincular produto', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(companyRecord);
    harness.tx.responsibleCompany.update.mockResolvedValue(companyRecord);
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({ id: LINK_ID, validTo: null });

    await updateCompany(buildSession(), {
      companyId: COMPANY_ID,
      name: 'Empresa Responsável SA',
      unlinkProductId: PRODUCT_ID,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'END_PRODUCT_LINK' }),
    });
  });

  it('exige código e nome no produto inline', async () => {
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(companyRecord);
    harness.tx.responsibleCompany.update.mockResolvedValue(companyRecord);

    await expect(
      updateCompany(buildSession(), {
        companyId: COMPANY_ID,
        name: 'Empresa Responsável SA',
        createNewProduct: true,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Código e nome do produto são obrigatórios para novo produto.',
    });
  });

  it('recusa papel sem config:company:manage', async () => {
    await expect(
      updateCompany(buildSession('GESTOR'), { companyId: COMPANY_ID, name: 'Empresa Renomeada' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('createProductLink (Vínculos)', () => {
  it('cria vínculo sem janela anterior e audita', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1', name: 'Software Alpha' });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue({ id: COMPANY_ID, name: 'Empresa SA' });
    harness.tx.productCompanyLink.findFirst.mockResolvedValue(null);
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: LINK_ID });

    const result = await createProductLink(buildSession(), {
      productId: PRODUCT_ID,
      companyId: COMPANY_ID,
      validFrom: FUTURE_VIGENCY,
      repassAmount: '10,00',
    });

    expect(result.id).toBe(LINK_ID);
    expect(harness.tx.productCompanyLink.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        repassAmount: 10,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'LINK_PRODUCT_COMPANY', before: Prisma.JsonNull }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(
      createProductLink(buildSession(), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });

  it('recusa empresa inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue(null);

    await expect(
      createProductLink(buildSession(), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Empresa responsável não encontrada.' });
  });

  it('recusa vigência que não avança a janela aberta', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue({ id: COMPANY_ID });
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      validFrom: OPENED_AT,
      validTo: null,
    });

    await expect(
      createProductLink(buildSession(), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: '2026-06-01',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A nova vigência deve começar depois da vigência atual.',
      details: { validFrom: ['A nova vigência deve começar depois da vigência atual.'] },
    });
  });

  it('fecha a janela anterior antes de abrir a nova', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.responsibleCompany.findFirst.mockResolvedValue({ id: COMPANY_ID });
    harness.tx.productCompanyLink.findFirst.mockResolvedValue({
      id: LINK_ID,
      validFrom: OPENED_AT,
      validTo: null,
    });
    harness.tx.productCompanyLink.create.mockResolvedValue({ id: 'link-new' });

    await createProductLink(buildSession(), {
      productId: PRODUCT_ID,
      companyId: COMPANY_ID,
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`) },
    });
  });

  it('recusa papel sem config:link:manage', async () => {
    await expect(
      createProductLink(buildSession('COORDENADOR'), {
        productId: PRODUCT_ID,
        companyId: COMPANY_ID,
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('endProductLink (Vínculos)', () => {
  const openLink = {
    id: LINK_ID,
    validFrom: OPENED_AT,
    validTo: null,
    product: { ...productRecord },
    company: { ...companyRecord },
  };

  it('encerra no fim de vigência informado e audita', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(openLink);
    harness.tx.productCompanyLink.update.mockResolvedValue({
      ...openLink,
      validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
    });

    await endProductLink(buildSession(), { linkId: LINK_ID, validTo: FUTURE_VIGENCY });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'END_PRODUCT_LINK' }),
    });
  });

  it('usa a data atual quando a vigência final não é informada', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(openLink);
    harness.tx.productCompanyLink.update.mockResolvedValue(openLink);

    await endProductLink(buildSession(), { linkId: LINK_ID });

    expect(harness.tx.productCompanyLink.update).toHaveBeenCalledWith({
      where: { id: LINK_ID },
      data: { validTo: expect.any(Date) },
    });
  });

  it('recusa vínculo inexistente', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(null);

    await expect(endProductLink(buildSession(), { linkId: LINK_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Vínculo não encontrado.',
    });
  });

  it('recusa encerrar vínculo já encerrado', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue({
      ...openLink,
      validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
    });

    await expect(endProductLink(buildSession(), { linkId: LINK_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Vínculo já encerrado.',
    });
  });

  it('recusa fim de vigência anterior ao início', async () => {
    harness.tx.productCompanyLink.findUnique.mockResolvedValue(openLink);

    await expect(
      endProductLink(buildSession(), { linkId: LINK_ID, validTo: '2026-05-01' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Data de encerramento não pode ser anterior ao início da vigência.',
    });
  });

  it('recusa papel sem config:link:manage', async () => {
    await expect(
      endProductLink(buildSession('COORDENADOR'), { linkId: LINK_ID }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('createLicensePrice (Preço de licença)', () => {
  it('cria primeiro preço vigente e audita sem histórico', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1', name: 'Software Alpha' });
    harness.tx.licensePrice.findFirst.mockResolvedValue(null);
    harness.tx.licensePrice.create.mockResolvedValue({ id: 'price-1' });

    const result = await createLicensePrice(buildSession(), {
      productId: PRODUCT_ID,
      amount: '99,90',
      validFrom: FUTURE_VIGENCY,
    });

    expect(result.id).toBe('price-1');
    expect(harness.tx.licensePrice.create).toHaveBeenCalledWith({
      data: {
        productId: PRODUCT_ID,
        amount: 99.9,
        validFrom: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_LICENSE_PRICE', before: Prisma.JsonNull }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(
      createLicensePrice(buildSession(), {
        productId: PRODUCT_ID,
        amount: '99,90',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });

  it('recusa vigência que não avança a janela aberta', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID });
    harness.tx.licensePrice.findFirst.mockResolvedValue({
      id: 'price-1',
      amount: 100,
      validFrom: OPENED_AT,
      validTo: null,
    });

    await expect(
      createLicensePrice(buildSession(), {
        productId: PRODUCT_ID,
        amount: '99,90',
        validFrom: '2026-06-01',
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A nova vigência deve começar depois da vigência atual.',
    });
    expect(harness.tx.licensePrice.create).not.toHaveBeenCalled();
  });

  it('fecha o preço anterior e audita o histórico', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue({
      id: 'price-1',
      amount: 100,
      validFrom: OPENED_AT,
      validTo: null,
    });
    harness.tx.licensePrice.create.mockResolvedValue({ id: 'price-2' });

    await createLicensePrice(buildSession(), {
      productId: PRODUCT_ID,
      amount: '99,90',
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.licensePrice.update).toHaveBeenCalledWith({
      where: { id: 'price-1' },
      data: { validTo: new Date(`${FUTURE_VIGENCY}T00:00:00.000Z`) },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        before: expect.objectContaining({ amount: 100, validTo: null }),
      }),
    });
  });

  it('valida valor maior que zero', async () => {
    await expect(
      createLicensePrice(buildSession(), {
        productId: PRODUCT_ID,
        amount: '0',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para preço de licença.',
      details: { amount: ['O valor deve ser maior que zero.'] },
    });
  });

  it('recusa papel sem config:license-price:manage', async () => {
    await expect(
      createLicensePrice(buildSession('FUNCIONARIO'), {
        productId: PRODUCT_ID,
        amount: '99,90',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('createParticipation (Participações)', () => {
  it('cria regra em RASCUNHO com percentual informado', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue({ amount: 100 });
    harness.tx.productParticipation.findFirst.mockResolvedValue(null);
    harness.tx.productParticipation.create.mockResolvedValue({ id: PARTICIPATION_ID });

    const result = await createParticipation(buildSession(), {
      productId: PRODUCT_ID,
      actor: 'SPE',
      role: 'Fornecedor SPE',
      sharePercent: '10',
      validFrom: FUTURE_VIGENCY,
    });

    expect(result.id).toBe(PARTICIPATION_ID);
    expect(harness.tx.productParticipation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: 'RASCUNHO', sharePercent: 10, shareAmount: null }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_PARTICIPATION' }),
    });
  });

  it('exige parcela em R$ ou em %', async () => {
    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'SPE',
        role: 'Fornecedor SPE',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Informe a parcela da receita em R$ ou em %.',
      details: { shareAmount: ['Informe a parcela em R$.'] },
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa percentual menor ou igual a zero', async () => {
    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'SPE',
        role: 'Fornecedor SPE',
        sharePercent: '0',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A parcela deve ser maior que zero.',
      details: { sharePercent: ['A parcela deve ser maior que zero.'] },
    });
  });

  it('recusa percentual acima de 100', async () => {
    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'SPE',
        role: 'Fornecedor SPE',
        sharePercent: '101',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A parcela não pode ultrapassar 100%.',
    });
  });

  it('calcula o percentual a partir do valor em R$ e do preço vigente', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue({ amount: 100 });
    harness.tx.productParticipation.findFirst.mockResolvedValue(null);
    harness.tx.productParticipation.create.mockResolvedValue({ id: PARTICIPATION_ID });

    await createParticipation(buildSession(), {
      productId: PRODUCT_ID,
      actor: 'SPE',
      role: 'Fornecedor SPE',
      shareAmount: '10,00',
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.productParticipation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sharePercent: 10, shareAmount: 10 }),
    });
  });

  it('mantém percentual zero quando não há preço vigente', async () => {
    harness.tx.product.findFirst.mockResolvedValue({ id: PRODUCT_ID, code: 'SOFT-1' });
    harness.tx.licensePrice.findFirst.mockResolvedValue(null);
    harness.tx.productParticipation.findFirst.mockResolvedValue(null);
    harness.tx.productParticipation.create.mockResolvedValue({ id: PARTICIPATION_ID });

    await createParticipation(buildSession(), {
      productId: PRODUCT_ID,
      actor: 'SPE',
      role: 'Fornecedor SPE',
      shareAmount: '10,00',
      validFrom: FUTURE_VIGENCY,
    });

    expect(harness.tx.productParticipation.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ sharePercent: 0 }),
    });
  });

  it('recusa produto inexistente', async () => {
    harness.tx.product.findFirst.mockResolvedValue(null);

    await expect(
      createParticipation(buildSession(), {
        productId: PRODUCT_ID,
        actor: 'SPE',
        role: 'Fornecedor SPE',
        sharePercent: '10',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Produto não encontrado.' });
  });

  it('recusa papel sem config:participation:manage', async () => {
    await expect(
      createParticipation(buildSession('GESTOR'), {
        productId: PRODUCT_ID,
        actor: 'SPE',
        role: 'Fornecedor SPE',
        sharePercent: '10',
        validFrom: FUTURE_VIGENCY,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('approveParticipation (Participações)', () => {
  it('aprova regra em RASCUNHO e audita a transição', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue({
      id: PARTICIPATION_ID,
      status: 'RASCUNHO',
      sharePercent: 10,
    });
    harness.tx.productParticipation.update.mockResolvedValue({
      id: PARTICIPATION_ID,
      status: 'APROVADA',
      sharePercent: 10,
    });

    const result = await approveParticipation(buildSession(), PARTICIPATION_ID);

    expect(result.status).toBe('APROVADA');
    expect(harness.tx.productParticipation.update).toHaveBeenCalledWith({
      where: { id: PARTICIPATION_ID },
      data: { status: 'APROVADA' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'APPROVE_PARTICIPATION',
        before: expect.objectContaining({ status: 'RASCUNHO' }),
        after: expect.objectContaining({ status: 'APROVADA' }),
      }),
    });
  });

  it('recusa identificador fora do formato UUID', async () => {
    await expect(approveParticipation(buildSession(), 'x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Participação não encontrada.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa participação inexistente', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(null);

    await expect(
      approveParticipation(buildSession(), PARTICIPATION_ID),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Participação não encontrada.' });
  });

  it('recusa aprovação repetida', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue({
      id: PARTICIPATION_ID,
      status: 'APROVADA',
      sharePercent: 10,
    });

    await expect(approveParticipation(buildSession(), PARTICIPATION_ID)).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Participação já está aprovada.',
    });
  });

  it('recusa papel sem config:participation:manage', async () => {
    await expect(
      approveParticipation(buildSession('COORDENADOR'), PARTICIPATION_ID),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
});

describe('updateParticipation (Participações)', () => {
  const openRule = {
    id: PARTICIPATION_ID,
    productId: PRODUCT_ID,
    sharePercent: 25,
    shareAmount: null,
    role: 'Fornecedor SPE',
  };

  it('atualiza papel mantendo o percentual atual', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(openRule);
    harness.tx.productParticipation.update.mockResolvedValue({
      ...openRule,
      role: 'Fornecedor Revisado',
    });

    await updateParticipation(buildSession(), {
      participationId: PARTICIPATION_ID,
      role: 'Fornecedor Revisado',
    });

    expect(harness.tx.productParticipation.update).toHaveBeenCalledWith({
      where: { id: PARTICIPATION_ID },
      data: { sharePercent: 25, shareAmount: null, role: 'Fornecedor Revisado' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'UPDATE_PARTICIPATION' }),
    });
  });

  it('recalcula o percentual quando o valor em R$ muda', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(openRule);
    harness.tx.licensePrice.findFirst.mockResolvedValue({ amount: 100 });
    harness.tx.productParticipation.update.mockResolvedValue(openRule);

    await updateParticipation(buildSession(), {
      participationId: PARTICIPATION_ID,
      shareAmount: '40,00',
    });

    expect(harness.tx.productParticipation.update).toHaveBeenCalledWith({
      where: { id: PARTICIPATION_ID },
      data: expect.objectContaining({ sharePercent: 40, shareAmount: 40 }),
    });
  });

  it('recusa participação inexistente', async () => {
    harness.tx.productParticipation.findUnique.mockResolvedValue(null);

    await expect(
      updateParticipation(buildSession(), { participationId: PARTICIPATION_ID, role: 'Novo papel' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND', message: 'Participação não encontrada.' });
  });

  it('valida percentual acima de 100', async () => {
    await expect(
      updateParticipation(buildSession(), { participationId: PARTICIPATION_ID, sharePercent: '101' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A parcela não pode ultrapassar 100%.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem config:participation:manage', async () => {
    await expect(
      updateParticipation(buildSession('GESTOR'), {
        participationId: PARTICIPATION_ID,
        role: 'Novo papel',
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });
    expect(harness.permissions).toEqual([]);
  });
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
