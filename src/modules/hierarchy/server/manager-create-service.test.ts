import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';

const mockTx = {
  user: { findUnique: vi.fn(), create: vi.fn() },
  auditLog: { create: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  assertDocUnique: vi.fn(),
  createPartnerOrg: vi.fn(),
  upsertDdds: vi.fn(),
  createHash: vi.fn(),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/password', () => ({ createPasswordHash: mocks.createHash }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));
vi.mock('@/lib/encrypt', () => ({
  encryptField: vi.fn((val: string) => `enc:${val}`),
  hashDocument: vi.fn((val: string) => `hash:${val}`),
}));
vi.mock('@/lib/logger', () => ({ createCorrelationId: vi.fn(() => 'corr-1') }));
vi.mock('./partner-organization-service', () => ({
  assertDocumentIsUnique: mocks.assertDocUnique,
  createPartnerOrganization: mocks.createPartnerOrg,
}));
vi.mock('./manager-ddd-route-service', () => ({ upsertManagerDddRoutes: mocks.upsertDdds }));

import { createManager } from './manager-create-service';

const supportSession: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'user-sup',
  organizationId: 'org-sup',
  email: 'sup@khroma.local',
  role: 'SUPORTE',
  scope: 'SUPORTE',
};

const validInput = {
  name: 'Gestor Sul',
  fullName: 'Maria Silva',
  email: 'Maria@Gestor.local',
  password: 'Password123!',
  document: '11222333000181',
  isDistributor: true,
  commissionPercent: 10,
  cep: '01001000',
  street: 'Praça da Sé',
  addressNumber: '100',
  phone: '11999990000',
};

describe('createManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.user.findUnique.mockResolvedValue(null);
    mocks.assertDocUnique.mockResolvedValue(undefined);
    mocks.createPartnerOrg.mockResolvedValue({ id: 'org-new', name: 'Gestor Sul', isDistributor: true });
    mocks.createHash.mockResolvedValue('hashed');
    mockTx.user.create.mockResolvedValue({ id: 'u-new', email: 'maria@gestor.local', fullName: 'Maria Silva', role: 'GESTOR' });
    mockTx.auditLog.create.mockResolvedValue({});
  });

  it('bloqueia perfil diferente de SUPORTE e rejeita payload inválido', async () => {
    await expect(createManager({ ...supportSession, role: 'GESTOR', scope: 'GESTOR' }, validInput)).rejects.toThrow(
      ForbiddenError,
    );
    await expect(createManager(supportSession, { name: '' })).rejects.toThrow(ValidationError);
  });

  it('rejeita e-mail já cadastrado', async () => {
    mockTx.user.findUnique.mockResolvedValue({ id: 'existing' });
    await expect(createManager(supportSession, validInput)).rejects.toThrow(ConflictError);
  });

  it('cria gestor sem DDDs atribuídos', async () => {
    const res = await createManager(supportSession, validInput);
    expect(res.organization.id).toBe('org-new');
    expect(mocks.upsertDdds).not.toHaveBeenCalled();
    expect(mockTx.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('cria gestor e registra rotas DDD quando assignedDdds é informado', async () => {
    await createManager(supportSession, { ...validInput, assignedDdds: '11,12', regionName: 'SP Capital' });
    expect(mocks.upsertDdds).toHaveBeenCalledWith(mockTx, 'org-new', 'SP Capital', '11,12');

    await createManager(supportSession, { ...validInput, assignedDdds: '41' });
    expect(mocks.upsertDdds).toHaveBeenCalledWith(mockTx, 'org-new', 'Gestor Sul', '41');
  });
});
