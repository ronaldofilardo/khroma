import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  escalate: vi.fn(),
  revalidate: vi.fn(),
  formatError: vi.fn((err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('./kit-escalation-service', () => ({ escalateKitShortageToSuporte: mocks.escalate }));
vi.mock('./equipment-action-error', () => ({ formatEquipmentActionError: mocks.formatError }));

import { escalateKitShortageAction } from './kit-escalation-action';

const reqUuid = '11111111-1111-4111-8111-111111111111';

function buildForm(fields: Record<string, string>): FormData {
  const fd = new FormData();
  Object.entries(fields).forEach(([key, val]) => fd.set(key, val));
  return fd;
}

describe('escalateKitShortageAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', role: 'GESTOR' });
    mocks.escalate.mockResolvedValue({ requestCodes: ['SOL-1', 'SOL-2'] });
  });

  it('rejeita originRequestId inválido', async () => {
    const res = await escalateKitShortageAction({ ok: false, message: '' }, buildForm({ originRequestId: 'bad' }));
    expect(res.ok).toBe(false);
  });

  it('escalona faltantes com e sem observações e revalida rotas', async () => {
    const res = await escalateKitShortageAction(
      { ok: false, message: '' },
      buildForm({ originRequestId: reqUuid, notes: 'urgente' }),
    );
    expect(res).toEqual({ ok: true, message: 'Faltantes encaminhados ao Suporte Central (SOL-1, SOL-2)!' });
    expect(mocks.revalidate).toHaveBeenCalledTimes(3);

    await escalateKitShortageAction({ ok: false, message: '' }, buildForm({ originRequestId: reqUuid }));
    expect(mocks.escalate).toHaveBeenLastCalledWith(expect.any(Object), { originRequestId: reqUuid, notes: undefined });
  });

  it('formata erro quando o serviço falha', async () => {
    mocks.escalate.mockRejectedValueOnce(new Error('falhou'));
    const res = await escalateKitShortageAction({ ok: false, message: '' }, buildForm({ originRequestId: reqUuid }));
    expect(res).toEqual({ ok: false, message: 'falhou' });
  });
});
