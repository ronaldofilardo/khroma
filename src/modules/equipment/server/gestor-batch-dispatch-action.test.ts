import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  dispatch: vi.fn(),
  revalidate: vi.fn(),
  formatError: vi.fn((err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('./equipment-gestor-batch-fulfill-service', () => ({ dispatchKitGroupFromGestor: mocks.dispatch }));
vi.mock('./equipment-action-error', () => ({
  formatEquipmentActionError: mocks.formatError,
  safeParseJsonArray: (raw: string) => JSON.parse(raw),
}));

import { dispatchKitGroupFromGestorAction } from './gestor-batch-dispatch-action';

const reqUuid = '11111111-1111-4111-8111-111111111111';

function buildForm(fields: Record<string, string>): FormData {
  const fd = new FormData();
  Object.entries(fields).forEach(([key, val]) => fd.set(key, val));
  return fd;
}

describe('dispatchKitGroupFromGestorAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', role: 'GESTOR' });
    mocks.dispatch.mockResolvedValue({ totalUnits: 3, requestCount: 2 });
  });

  it('retorna erro quando integrador ou lista de pedidos é inválida', async () => {
    expect(await dispatchKitGroupFromGestorAction({ ok: false, message: '' }, buildForm({}))).toMatchObject({
      ok: false,
    });
    expect(
      await dispatchKitGroupFromGestorAction(
        { ok: false, message: '' },
        buildForm({ integratorOrgId: 'int-1', entriesJson: '[]' }),
      ),
    ).toMatchObject({ ok: false });
  });

  it('despacha kit completo e revalida rotas', async () => {
    const res = await dispatchKitGroupFromGestorAction(
      { ok: false, message: '' },
      buildForm({
        integratorOrgId: 'int-1',
        transportInvoiceNumber: 'NF-99',
        entriesJson: JSON.stringify([{ requestId: reqUuid, serialNumbers: ['SN-1'] }]),
      }),
    );

    expect(res).toEqual({
      ok: true,
      message: 'Kit atendido: 3 equipamento(s) em 2 pedido(s) despachado(s).',
    });
    expect(mocks.revalidate).toHaveBeenCalledTimes(3);
  });

  it('captura erro de serviço e delega ao formatador', async () => {
    mocks.dispatch.mockRejectedValueOnce(new Error('falha'));
    const res = await dispatchKitGroupFromGestorAction(
      { ok: false, message: '' },
      buildForm({
        integratorOrgId: 'int-1',
        entriesJson: JSON.stringify([{ requestId: reqUuid, serialNumbers: ['SN-1'] }]),
      }),
    );
    expect(res).toEqual({ ok: false, message: 'falha' });
  });
});
