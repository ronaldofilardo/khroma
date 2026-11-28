import { Prisma } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';
import { listSupportBilling } from './support-billing';
import { listBillingPanel } from './billing-panel';
import {
  cancelCharge,
  generateBatchConsumerCharges,
  generateConsumerCharge,
  markOwnChargePaid,
} from './consumer-charge-service';
import {
  emitClosingReport,
  generateClosingReport,
} from './closing-report-service';
import { processAsaasEvent } from './asaas-webhook-service';

/**
 * Baseline de caracterização do motor financeiro (STE-DEV R-15).
 * Captura o comportamento atual antes da decomposição por sub-domínio.
 * Relógio congelado e transação substituída por tx falso tipado.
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
  charge: ModelMock;
  closingReport: ModelMock;
  consumerAccount: ModelMock;
  delinquencyPolicy: ModelMock;
  accessBlock: ModelMock;
  organization: ModelMock;
  operationalFeeEntry: ModelMock;
  asaasEvent: ModelMock;
  auditLog: ModelMock;
};

const harness = vi.hoisted(() => {  const createModel = () => ({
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
    charge: createModel(),
    closingReport: createModel(),
    consumerAccount: createModel(),
    delinquencyPolicy: createModel(),
    accessBlock: createModel(),
    organization: createModel(),
    operationalFeeEntry: createModel(),
    asaasEvent: createModel(),
    auditLog: createModel(),
  });
  return {
    createTx,
    tx: createTx() as FakeTx,
    permissions: [] as string[],
    systemCalls: 0,
  };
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
  executeSystemTransaction: vi.fn(
    async (callback: (tx: unknown) => Promise<unknown>) => {
      harness.systemCalls += 1;
      return callback(harness.tx);
    },
  ),
  executeAuthTransaction: vi.fn(),
  executeOperatorTransaction: vi.fn(),
  newCorrelationId: vi.fn(() => 'correlation-fixed'),
}));

const FROZEN_NOW = new Date('2026-11-22T12:00:00.000Z');
const ACCOUNT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CHARGE_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const REPORT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ITEM_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

const itemRecord = {
  id: ITEM_ID,
  productId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  description: 'Licença de software',
  status: 'LIGADO' as const,
  product: {
    code: 'SOFT-1',
    active: true,
    licensePrices: [
      { validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 100 },
    ],
  },
};

const faturableAccount = {
  id: ACCOUNT_ID,
  dueDay: 25,
  items: [itemRecord],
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

function daysAgo(days: number): Date {
  return new Date(FROZEN_NOW.getTime() - days * 86_400_000);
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
  harness.systemCalls = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('listBillingPanel (Painel do Integrador)', () => {
  it('avalia o acesso e devolve contas, cobranças, relatórios e blocos', async () => {
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await listBillingPanel(buildSession());

    expect(result).toEqual({ accounts: [], charges: [], reports: [], openBlocks: [] });
    expect(harness.permissions).toEqual(['billing:read']);
    expect(harness.systemCalls).toBe(1);
  });

  it('marca cobrança EMITIDA vencida como VENCIDA sem bloquear a conta', async () => {
    const overdueCharge = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(1),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([overdueCharge]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.charge.update.mockResolvedValue({ ...overdueCharge, status: 'VENCIDA' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'VENCIDA' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'MARK_CHARGE_OVERDUE', actorId: null }),
    });
    expect(harness.tx.accessBlock.create).not.toHaveBeenCalled();
  });

  it('abre bloco de conta após o prazo da política', async () => {
    const longOverdue = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(10),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([longOverdue]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.charge.update.mockResolvedValue({ ...longOverdue, status: 'VENCIDA' });
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.create.mockResolvedValue({ id: 'block-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.accessBlock.create).toHaveBeenCalledWith({
      data: {
        organizationId: 'org-1',
        scope: 'CONTA',
        consumerAccountId: ACCOUNT_ID,
        reason: 'Cobrança do consumidor sem quitação após o prazo da política.',
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'BLOCK_ACCESS', entityType: 'AccessBlock' }),
    });
  });

  it('não abre bloco duplicado quando já existe bloco aberto', async () => {
    const longOverdue = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(10),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([longOverdue]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.charge.update.mockResolvedValue({ ...longOverdue, status: 'VENCIDA' });
    harness.tx.accessBlock.findFirst.mockResolvedValue({ id: 'block-open' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.accessBlock.create).not.toHaveBeenCalled();
  });

  it('usa o prazo da política vigente em vez do padrão', async () => {
    const overdueCharge = {
      id: CHARGE_ID,
      consumerAccountId: ACCOUNT_ID,
      dueDate: daysAgo(10),
      status: 'EMITIDA',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([overdueCharge]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([
      { blockAfterDays: 30, validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null },
    ]);
    harness.tx.charge.update.mockResolvedValue({ ...overdueCharge, status: 'VENCIDA' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.accessBlock.create).not.toHaveBeenCalled();
  });

  it('marca relatório vencido e bloqueia o integrador inteiro', async () => {
    const overdueReport = {
      id: REPORT_ID,
      dueDate: daysAgo(1),
      status: 'AGUARDANDO_PAGAMENTO',
    };
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([overdueReport]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.closingReport.update.mockResolvedValue({ ...overdueReport, status: 'VENCIDO' });
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.create.mockResolvedValue({ id: 'block-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValueOnce([]);
    harness.tx.closingReport.findMany.mockResolvedValueOnce([]);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    await listBillingPanel(buildSession());

    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, organizationId: 'org-1' },
      data: { status: 'VENCIDO' },
    });
    expect(harness.tx.accessBlock.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ scope: 'INTEGRADOR', consumerAccountId: null }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'MARK_REPORT_OVERDUE' }),
    });
  });

  it('recusa papel sem billing:read', async () => {
    await expect(listBillingPanel(buildSession('COORDENADOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(harness.permissions).toEqual([]);
    expect(harness.systemCalls).toBe(0);
  });

  it('recusa escopo que não é INTEGRADOR', async () => {
    await expect(listBillingPanel(buildSession('SUPORTE'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Operação exclusiva do Integrador.',
    });
    expect(harness.permissions).toEqual([]);
    expect(harness.systemCalls).toBe(0);
  });
});

describe('generateConsumerCharge (Cobrança ao consumidor)', () => {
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

describe('cancelCharge (Cancelamento)', () => {
  it('cancela cobrança em aberto e audita antes/depois', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      period: '2026-12',
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'CANCELADA' });

    const result = await cancelCharge(buildSession(), { chargeId: CHARGE_ID });

    expect(result.status).toBe('CANCELADA');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'CANCELADA' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'CANCEL_CONSUMER_CHARGE',
        before: expect.objectContaining({ status: 'EMITIDA', period: '2026-12' }),
        after: expect.objectContaining({ status: 'CANCELADA' }),
      }),
    });
  });

  it('recusa cobrança inexistente na organização', async () => {
    harness.tx.charge.findFirst.mockResolvedValue(null);

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Cobrança não encontrada.',
    });
  });

  it('recusa cancelamento de cobrança quitada', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'PAGA',
      period: '2026-12',
    });

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Cobrança já quitada: cancelamento indisponível.',
    });
  });

  it('recusa cancelamento repetido', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'CANCELADA',
      period: '2026-12',
    });

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Cobrança já cancelada.',
    });
  });

  it('valida o identificador da cobrança', async () => {
    await expect(cancelCharge(buildSession(), { chargeId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para cancelamento.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(cancelCharge(buildSession('SUPORTE'), { chargeId: CHARGE_ID })).rejects
      .toMatchObject({
        code: 'FORBIDDEN',
        message: 'Ação não autorizada para o papel SUPORTE.',
      });
    expect(harness.permissions).toEqual([]);
  });
});

describe('markOwnChargePaid (Quitação manual de canal próprio)', () => {
  it('quita cobrança OWN e libera os blocos da conta', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      channel: 'OWN',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });
    harness.tx.charge.update.mockResolvedValue({
      id: CHARGE_ID,
      status: 'PAGA',
      paidAt: FROZEN_NOW,
    });
    harness.tx.accessBlock.findMany.mockResolvedValue([{ id: 'block-1', reason: 'Motivo antigo' }]);
    harness.tx.accessBlock.update.mockResolvedValue({});

    const result = await markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID });

    expect(result.status).toBe('PAGA');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'PAGA', paidAt: FROZEN_NOW },
    });
    expect(harness.tx.accessBlock.update).toHaveBeenCalledWith({
      where: { id: 'block-1', organizationId: 'org-1' },
      data: { endedAt: FROZEN_NOW },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'RELEASE_ACCESS' }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        after: expect.objectContaining({ releasedBlocks: 1 }),
      }),
    });
  });

  it('recusa canal Asaas: quitação chega pelo webhook', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      channel: 'ASAAS',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Canal Asaas: a quitação chega automaticamente pelo webhook.',
    });
  });

  it('recusa quitação de cobrança fora de aberto', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'PAGA',
      channel: 'OWN',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Cobrança não está em aberto.',
    });
  });

  it('recusa cobrança inexistente', async () => {
    harness.tx.charge.findFirst.mockResolvedValue(null);

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Cobrança não encontrada.',
    });
  });

  it('valida o identificador da cobrança', async () => {
    await expect(markOwnChargePaid(buildSession(), { chargeId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para quitação.',
    });
    expect(harness.permissions).toEqual([]);
  });
});

describe('generateClosingReport (Fechamento mensal)', () => {
  it('gera retrato de licenças mais taxas e audita', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      { id: ACCOUNT_ID, name: 'Conta Alpha', items: [itemRecord] },
    ]);
    harness.tx.charge.findMany.mockResolvedValue([
      {
        id: CHARGE_ID,
        consumerAccountId: ACCOUNT_ID,
        period: '2026-10',
        consumerAccount: { name: 'Conta Alpha' },
        items: [{ id: 'fee-item-1' }],
      },
    ]);
    harness.tx.closingReport.create.mockResolvedValue({ id: REPORT_ID });

    const result = await generateClosingReport(buildSession(), { period: '2026-11' });

    expect(result.id).toBe(REPORT_ID);
    expect(harness.tx.closingReport.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-1',
        managerId: 'manager-1',
        period: '2026-11',
        totalAmount: 102,
        status: 'GERADO',
        lines: {
          create: [
            expect.objectContaining({ type: 'LICENSE', amount: 100, quantity: 1 }),
            expect.objectContaining({ type: 'FEE', amount: 2, chargeId: CHARGE_ID }),
          ],
        },
      }),
      include: { lines: true },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'GENERATE_CLOSING_REPORT',
        after: expect.objectContaining({ total: 102, licenseLines: 1, feeLines: 1 }),
      }),
    });
  });

  it('recusa período já fechado', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({ id: REPORT_ID });

    await expect(
      generateClosingReport(buildSession(), { period: '2026-11' }),
    ).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Já existe fechamento para o período 2026-11.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });

  it('recusa ativo sem preço vigente', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1' });
    harness.tx.consumerAccount.findMany.mockResolvedValue([
      {
        id: ACCOUNT_ID,
        name: 'Conta Alpha',
        items: [{ ...itemRecord, product: { code: 'SOFT-1', active: true, licensePrices: [] } }],
      },
    ]);

    await expect(
      generateClosingReport(buildSession(), { period: '2026-11' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'Licença sem preço vigente: SOFT-1. Cadastre o preço no SUPORTE antes de gerar o fechamento.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });

  it('valida o período do fechamento', async () => {
    await expect(generateClosingReport(buildSession(), { period: '2026-13' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para fechamento.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(
      generateClosingReport(buildSession('SUPORTE'), { period: '2026-11' }),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });
});

describe('emitClosingReport (Emissão do fechamento)', () => {
  it('emite com vencimento em 10 dias e audita', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'GERADO',
      period: '2026-11',
      totalAmount: 102,
    });
    harness.tx.closingReport.update.mockResolvedValue({
      id: REPORT_ID,
      status: 'AGUARDANDO_PAGAMENTO',
      dueDate: new Date('2026-12-02T12:00:00.000Z'),
    });

    const result = await emitClosingReport(buildSession(), { reportId: REPORT_ID });

    expect(result.status).toBe('AGUARDANDO_PAGAMENTO');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, organizationId: 'org-1' },
      data: {
        status: 'AGUARDANDO_PAGAMENTO',
        dueDate: new Date('2026-12-02T12:00:00.000Z'),
        asaasChargeId: expect.stringMatching(/^asaas_sim_/),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'EMIT_CLOSING_REPORT',
        before: expect.objectContaining({ status: 'GERADO' }),
        after: expect.objectContaining({ total: 102 }),
      }),
    });
  });

  it('recusa fechamento inexistente na organização', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);

    await expect(emitClosingReport(buildSession(), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Fechamento não encontrado.',
    });
  });

  it('recusa emissão repetida', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'AGUARDANDO_PAGAMENTO',
      period: '2026-11',
      totalAmount: 102,
    });

    await expect(emitClosingReport(buildSession(), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Fechamento já emitido ou encerrado.',
    });
  });

  it('valida o identificador do relatório', async () => {
    await expect(emitClosingReport(buildSession(), { reportId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para emissão.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(
      emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID }),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });
});

describe('processAsaasEvent (Webhook)', () => {
  const paymentReceived = {
    eventId: 'evt-100001',
    type: 'PAYMENT_RECEIVED',
    payment: { charge: 'asaas_sim_1', status: 'RECEIVED', value: 102 },
  };

  it('processa pagamento de cobrança em aberto e registra a taxa', async () => {
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [{ type: 'FEE' }],
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'PAGA' });
    harness.tx.operationalFeeEntry.create.mockResolvedValue({});
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await processAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'PAGA', paidAt: FROZEN_NOW },
    });
    expect(harness.tx.operationalFeeEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ kind: 'APURADA', amount: 2, chargeId: CHARGE_ID }),
    });
    expect(harness.tx.asaasEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-1' },
      data: expect.objectContaining({ outcome: 'PROCESSED' }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        actorId: null,
        after: expect.objectContaining({ feeRegistered: true, releasedBlocks: 0 }),
      }),
    });
  });

  it('ignora pagamento repetido de cobrança já quitada', async () => {
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'PAGA',
      items: [{ type: 'FEE' }],
    });

    const result = await processAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('IGNORED');
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
    expect(harness.tx.asaasEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-1' },
      data: expect.objectContaining({ outcome: 'IGNORED' }),
    });
  });

  it('descarta evento duplicado pelo identificador', async () => {
    harness.tx.asaasEvent.create.mockRejectedValue(uniqueConstraintError());

    const result = await processAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('DUPLICATE');
    expect(harness.tx.charge.findUnique).not.toHaveBeenCalled();
    expect(harness.tx.asaasEvent.update).not.toHaveBeenCalled();
  });

  it('quita relatório de fechamento correspondente', async () => {
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'org-1',
      status: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'QUITADO' });
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await processAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, organizationId: 'org-1' },
      data: { status: 'QUITADO', paidAt: FROZEN_NOW },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'QUIT_CLOSING_REPORT' }),
    });
  });

  it('responde NOT_FOUND quando a cobrança não existe', async () => {
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue(null);

    const result = await processAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('NOT_FOUND');
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('estorna pagamento com devolução da taxa apurada', async () => {
    const paymentDeleted = {
      eventId: 'evt-200001',
      type: 'PAYMENT_DELETED',
      payment: { charge: 'asaas_sim_1' },
    };
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-2' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'PAGA',
      items: [{ type: 'FEE' }],
      feeEntries: [{ kind: 'APURADA' }],
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'ESTORNADA' });
    harness.tx.operationalFeeEntry.create.mockResolvedValue({});

    const result = await processAsaasEvent(paymentDeleted);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'ESTORNADA', paidAt: null },
    });
    expect(harness.tx.operationalFeeEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ kind: 'ESTORNO', amount: -2 }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'REFUND_CHARGE' }),
    });
  });

  it('ignora estorno de cobrança não quitada', async () => {
    const paymentDeleted = {
      eventId: 'evt-200002',
      type: 'PAYMENT_DELETED',
      payment: { charge: 'asaas_sim_1' },
    };
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-2' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [],
      feeEntries: [],
    });

    const result = await processAsaasEvent(paymentDeleted);

    expect(result.outcome).toBe('IGNORED');
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('marca o evento como erro quando a aplicação falha', async () => {
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [],
    });
    harness.tx.charge.update.mockRejectedValue(new Error('banco indisponível'));

    await expect(processAsaasEvent(paymentReceived)).rejects.toThrow('banco indisponível');
    expect(harness.tx.asaasEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-1' },
      data: expect.objectContaining({ outcome: 'ERROR' }),
    });
  });

  it('valida o payload do webhook', async () => {
    await expect(
      processAsaasEvent({ eventId: 'evt-1', type: 'OUTRO_TIPO', payment: { charge: 'x' } }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Payload de webhook inválido.',
    });
    expect(harness.systemCalls).toBe(0);
  });
});

describe('listSupportBilling (Visão do SUPORTE)', () => {
  it('devolve relatórios, cobranças, taxas e nomes de organização', async () => {
    harness.tx.closingReport.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.operationalFeeEntry.findMany.mockResolvedValue([]);
    harness.tx.organization.findMany.mockResolvedValue([
      { id: 'org-1', name: 'Integrador Alpha' },
      { id: 'org-2', name: 'Integrador Beta' },
    ]);

    const result = await listSupportBilling(buildSession('SUPORTE'));

    expect(result.reports).toEqual([]);
    expect(result.charges).toEqual([]);
    expect(result.feeEntries).toEqual([]);
    expect(result.orgNames).toEqual({
      'org-1': 'Integrador Alpha',
      'org-2': 'Integrador Beta',
    });
    expect(harness.permissions).toEqual(['billing:read']);
  });

  it('filtra cobranças excluídas na leitura', async () => {
    harness.tx.closingReport.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.operationalFeeEntry.findMany.mockResolvedValue([]);
    harness.tx.organization.findMany.mockResolvedValue([]);

    await listSupportBilling(buildSession('SUPORTE'));

    expect(harness.tx.charge.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { deletedAt: null } }),
    );
  });

  it('recusa escopo que não é SUPORTE', async () => {
    await expect(listSupportBilling(buildSession('INTEGRADOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Acesso exclusivo do SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:read', async () => {
    await expect(listSupportBilling(buildSession('COORDENADOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(harness.permissions).toEqual([]);
  });
});
