import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  executeTenantTransaction: vi.fn(),
  recordAudit: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.executeTenantTransaction,
}));

vi.mock('@/server/audit', () => ({
  recordAudit: mocks.recordAudit,
}));

import { toggleProcessorAccountSignal } from './processor-signal-toggle-service';

const PROCESSOR_SESSION: Session = {
  sessionId: '00000000-0000-4000-8000-000000000001',
  userId: '00000000-0000-4000-8000-000000000002',
  organizationId: '00000000-0000-4000-8000-000000000003',
  role: 'PROCESSADOR',
  scope: 'PROCESSADOR',
  email: 'proc@xeqmate.test',
  expiresAt: new Date(Date.now() + 3_600_000),
};

const ACCOUNT_ID = '11111111-1111-4111-8111-111111111111';

function buildActiveRow(hasOpenBlock: boolean) {
  return {
    contract_item_id: '22222222-2222-4222-8222-222222222222',
    organization_id: '33333333-3333-4333-8333-333333333333',
    consumer_account_id: ACCOUNT_ID,
    account_name: 'Condomínio Alfa',
    serial_number: 'SN-001',
    is_third_party_hardware: false,
    product_code: 'KMS-0104',
    product_is_hardware: false,
    parent_serial_number: 'SN-001',
    parent_is_third_party: false,
    parent_product_code: 'KME-0202',
    has_open_block: hasOpenBlock,
  };
}

describe('toggleProcessorAccountSignal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('recusa papel diferente de PROCESSADOR', async () => {
    const supportSession: Session = { ...PROCESSOR_SESSION, role: 'SUPORTE', scope: 'SUPORTE' };
    await expect(
      toggleProcessorAccountSignal(supportSession, { consumerAccountId: ACCOUNT_ID, decision: 'RELEASE' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('recusa liberação quando cliente ou integrador tem bloqueio financeiro', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([buildActiveRow(true)]), outboxEvent: { create: vi.fn() } };
    mocks.executeTenantTransaction.mockImplementation(async (_s, _p, cb) => cb(tx, PROCESSOR_SESSION));

    await expect(
      toggleProcessorAccountSignal(PROCESSOR_SESSION, { consumerAccountId: ACCOUNT_ID, decision: 'RELEASE' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(tx.outboxEvent.create).not.toHaveBeenCalled();
  });

  it('emite sinal LICENSE_GRANTED e registra auditoria ao liberar cliente em dia', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([buildActiveRow(false)]), outboxEvent: { create: vi.fn() } };
    mocks.executeTenantTransaction.mockImplementation(async (_s, _p, cb) => cb(tx, PROCESSOR_SESSION));

    const result = await toggleProcessorAccountSignal(PROCESSOR_SESSION, {
      consumerAccountId: ACCOUNT_ID,
      decision: 'RELEASE',
    });

    expect(result).toEqual({ emittedCount: 1, consumerAccountId: ACCOUNT_ID, decision: 'RELEASE' });
    expect(tx.outboxEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ eventType: 'LICENSE_GRANTED', targetSystem: 'XEQMATE', status: 'PENDING' }),
      }),
    );
    expect(mocks.recordAudit).toHaveBeenCalledTimes(1);
  });

  it('permite corte manual emitindo LICENSE_REVOKED mesmo com bloqueio aberto', async () => {
    const tx = { $queryRaw: vi.fn().mockResolvedValue([buildActiveRow(true)]), outboxEvent: { create: vi.fn() } };
    mocks.executeTenantTransaction.mockImplementation(async (_s, _p, cb) => cb(tx, PROCESSOR_SESSION));

    const result = await toggleProcessorAccountSignal(PROCESSOR_SESSION, {
      consumerAccountId: ACCOUNT_ID,
      decision: 'CUT',
    });

    expect(result.decision).toBe('CUT');
    expect(tx.outboxEvent.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ eventType: 'LICENSE_REVOKED', targetSystem: 'XEQMATE' }),
      }),
    );
  });
});
