import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ValidationError } from '@/server/errors';

const mockTx = {
  supportDeadlineConfig: {
    findMany: vi.fn(),
    aggregate: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
};

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { recordAudit } from '@/server/audit';
import { createDeadlineConfig } from './closing-deadline-config-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-1',
  organizationId: 'org-1',
  email: 'suporte@khroma.local',
  role: 'SUPORTE',
  scope: 'SUPORTE',
};

describe('createDeadlineConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejeita payload inválido via Zod', async () => {
    await expect(
      createDeadlineConfig(session, { contestationDays: -1, minDaysBeforeDue: 2, validFrom: '2026-12-30' }),
    ).rejects.toThrow(ValidationError);
  });

  it('rejeita quando contestationDays/minDaysBeforeDue violam regra de domínio', async () => {
    mockTx.supportDeadlineConfig.findMany.mockResolvedValue([]);
    await expect(
      createDeadlineConfig(session, { contestationDays: 61, minDaysBeforeDue: 3, validFrom: '2026-12-30' }),
    ).rejects.toThrow(ValidationError);
  });

  it('cria primeira vigência quando não existe configuração atual', async () => {
    mockTx.supportDeadlineConfig.findMany.mockResolvedValue([]);
    mockTx.supportDeadlineConfig.aggregate.mockResolvedValue({ _max: { version: null } });
    mockTx.supportDeadlineConfig.create.mockResolvedValue({ id: 'cfg-1', version: 1 });

    const result = await createDeadlineConfig(session, {
      contestationDays: 5,
      minDaysBeforeDue: 3,
      validFrom: '2027-01-01T00:00:00.000Z',
    });

    expect(result).toEqual({ id: 'cfg-1', version: 1 });
    expect(mockTx.supportDeadlineConfig.update).not.toHaveBeenCalled();
    expect(recordAudit).toHaveBeenCalledWith(
      mockTx,
      'user-1',
      'org-1',
      expect.objectContaining({ action: 'CREATE_DEADLINE_CONFIG', entityId: 'cfg-1', before: null }),
    );
  });

  it('rejeita nova vigência anterior ou igual ao início da vigência atual', async () => {
    const activeFrom = new Date('2026-01-01T00:00:00.000Z');
    mockTx.supportDeadlineConfig.findMany.mockResolvedValue([
      { id: 'cfg-1', version: 1, contestationDays: 5, minDaysBeforeDue: 3, validFrom: activeFrom, validTo: null },
    ]);

    await expect(
      createDeadlineConfig(session, {
        contestationDays: 4,
        minDaysBeforeDue: 2,
        validFrom: '2025-12-01T00:00:00.000Z',
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('fecha vigência atual e incrementa versão ao criar nova vigência', async () => {
    const activeFrom = new Date('2026-01-01T00:00:00.000Z');
    const nextFrom = new Date('2027-02-01T00:00:00.000Z');
    mockTx.supportDeadlineConfig.findMany.mockResolvedValue([
      { id: 'cfg-1', version: 2, contestationDays: 5, minDaysBeforeDue: 3, validFrom: activeFrom, validTo: null },
    ]);
    mockTx.supportDeadlineConfig.aggregate.mockResolvedValue({ _max: { version: 2 } });
    mockTx.supportDeadlineConfig.update.mockResolvedValue({});
    mockTx.supportDeadlineConfig.create.mockResolvedValue({ id: 'cfg-2', version: 3 });

    const result = await createDeadlineConfig(session, {
      contestationDays: 6,
      minDaysBeforeDue: 4,
      validFrom: nextFrom,
    });

    expect(result).toEqual({ id: 'cfg-2', version: 3 });
    expect(mockTx.supportDeadlineConfig.update).toHaveBeenCalledWith({
      where: { id: 'cfg-1' },
      data: { validTo: nextFrom },
    });
    expect(recordAudit).toHaveBeenCalledWith(
      mockTx,
      'user-1',
      'org-1',
      expect.objectContaining({
        before: { version: 2, validFrom: activeFrom, validTo: null },
      }),
    );
  });
});
