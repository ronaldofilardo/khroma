import { describe, it, expect, vi, beforeEach } from 'vitest';
import { revalidatePath } from 'next/cache';
import { simulateAccountXeqmateSignalAction } from './xeqmate-simulate-account-action';
import { authenticateRequest } from '@/server/authenticate';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { emitXeqmateSignalsForItems } from './xeqmate-signal-emitter';
import type { Session, UserRole } from '@/server/session';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({ executeTenantTransaction: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));
vi.mock('./xeqmate-signal-emitter', () => ({ emitXeqmateSignalsForItems: vi.fn() }));

const ACCOUNT_ID = '11111111-1111-4111-8111-111111111111';

function buildSession(role: UserRole): Session {
  return {
    sessionId: 'sess-01',
    userId: 'user-01',
    organizationId: 'org-suporte',
    role,
    scope: role === 'GESTOR' ? 'GESTOR' : (role === 'INTEGRADOR' ? 'INTEGRADOR' : 'SUPORTE'),
    email: 'user@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

function buildForm(decision: 'RELEASE' | 'CUT'): FormData {
  const formData = new FormData();
  formData.set('consumerAccountId', ACCOUNT_ID);
  formData.set('decision', decision);
  return formData;
}

describe('simulateAccountXeqmateSignalAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['INTEGRADOR', 'GESTOR'] as const)('rejeita papel %s', async (role) => {
    vi.mocked(authenticateRequest).mockResolvedValue(buildSession(role));
    const response = await simulateAccountXeqmateSignalAction(buildForm('RELEASE'));
    expect(response.ok).toBe(false);
    expect(executeTenantTransaction).not.toHaveBeenCalled();
  });

  it('recusa simulação quando a conta não possui licenças ativas', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue(buildSession('SUPORTE'));
    const tx = {
      consumerAccount: { findFirst: vi.fn().mockResolvedValue({ id: ACCOUNT_ID, organizationId: 'org-int', name: 'Cliente Vazio' }) },
      contractItem: { findMany: vi.fn().mockResolvedValue([]) },
    };
    vi.mocked(executeTenantTransaction).mockImplementation(async (_session, _perm, callback) => callback(tx as never, buildSession('SUPORTE')));

    const response = await simulateAccountXeqmateSignalAction(buildForm('RELEASE'));

    expect(response.ok).toBe(false);
    expect(response.message).toContain('sem licenças ativas');
    expect(emitXeqmateSignalsForItems).not.toHaveBeenCalled();
  });

  it('recusa liberação quando há bloqueio financeiro aberto', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue(buildSession('SUPORTE'));
    const tx = {
      consumerAccount: { findFirst: vi.fn().mockResolvedValue({ id: ACCOUNT_ID, organizationId: 'org-int', name: 'Amore mio' }) },
      contractItem: { findMany: vi.fn().mockResolvedValue([{ id: 'ci-1' }]) },
      accessBlock: { findFirst: vi.fn().mockResolvedValue({ id: 'blk-1' }) },
    };
    vi.mocked(executeTenantTransaction).mockImplementation(async (_session, _perm, callback) => callback(tx as never, buildSession('SUPORTE')));

    const response = await simulateAccountXeqmateSignalAction(buildForm('RELEASE'));

    expect(response.ok).toBe(false);
    expect(response.message).toContain('bloqueio financeiro ativo');
    expect(emitXeqmateSignalsForItems).not.toHaveBeenCalled();
  });

  it('emite SUPPORT_SIMULATED_RELEASE, audita e revalida /painel/integradores', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue(buildSession('SUPORTE'));
    vi.mocked(emitXeqmateSignalsForItems).mockResolvedValue(2);
    const tx = {
      consumerAccount: { findFirst: vi.fn().mockResolvedValue({ id: ACCOUNT_ID, organizationId: 'org-int', name: 'Amore mio' }) },
      contractItem: { findMany: vi.fn().mockResolvedValue([{ id: 'ci-1' }, { id: 'ci-2' }]) },
      accessBlock: { findFirst: vi.fn().mockResolvedValue(null) },
    };
    vi.mocked(executeTenantTransaction).mockImplementation(async (_session, _perm, callback) => callback(tx as never, buildSession('SUPORTE')));

    const response = await simulateAccountXeqmateSignalAction(buildForm('RELEASE'));

    expect(response.ok).toBe(true);
    expect(emitXeqmateSignalsForItems).toHaveBeenCalledWith(tx, expect.objectContaining({ trigger: 'SUPPORT_SIMULATED_RELEASE', authorized: true }));
    expect(recordAudit).toHaveBeenCalledWith(tx, 'user-01', 'org-int', expect.objectContaining({ action: 'SIMULATE_XEQMATE_RELEASE' }));
    expect(revalidatePath).toHaveBeenCalledWith('/painel/integradores');
  });

  it('emite SUPPORT_SIMULATED_CUT e audita corte simulado pelo SUPORTE', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue(buildSession('SUPORTE'));
    vi.mocked(emitXeqmateSignalsForItems).mockResolvedValue(1);
    const tx = {
      consumerAccount: { findFirst: vi.fn().mockResolvedValue({ id: ACCOUNT_ID, organizationId: 'org-int', name: 'Amore mio' }) },
      contractItem: { findMany: vi.fn().mockResolvedValue([{ id: 'ci-1' }]) },
    };
    vi.mocked(executeTenantTransaction).mockImplementation(async (_session, _perm, callback) => callback(tx as never, buildSession('SUPORTE')));

    const response = await simulateAccountXeqmateSignalAction(buildForm('CUT'));

    expect(response.ok).toBe(true);
    expect(emitXeqmateSignalsForItems).toHaveBeenCalledWith(tx, expect.objectContaining({ trigger: 'SUPPORT_SIMULATED_CUT', authorized: false }));
    expect(recordAudit).toHaveBeenCalledWith(tx, 'user-01', 'org-int', expect.objectContaining({ action: 'SIMULATE_XEQMATE_CUT' }));
  });
});
