import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  applyLinks: vi.fn(),
  revalidate: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('./receipt-link-apply-service', () => ({ applyReceiptLinks: mocks.applyLinks }));
vi.mock('@/lib/error-translator', () => ({
  translateErrorMessage: (err: unknown) => (err instanceof Error ? err.message : 'erro'),
}));

import { applyReceiptLinksAction } from './receipt-link-actions';

describe('applyReceiptLinksAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', role: 'INTEGRADOR' });
  });

  it('rejeita quando não há seriais válidos no FormData', async () => {
    expect(await applyReceiptLinksAction({ ok: false, message: '' }, new FormData())).toEqual({
      ok: false,
      message: 'Nenhum equipamento informado.',
    });
  });

  it('vincula seriais com e sem pendentes e revalida rotas', async () => {
    mocks.applyLinks.mockResolvedValueOnce({ linked: 2, skipped: 1 });
    const fd = new FormData();
    fd.set('serialNumbers', ' SN-1, SN-2, ');
    const res = await applyReceiptLinksAction({ ok: false, message: '' }, fd);
    expect(res).toEqual({
      ok: true,
      message: '2 S/N vinculado(s) automaticamente. 1 ficou pendente para vínculo manual.',
    });
    expect(mocks.revalidate).toHaveBeenCalledTimes(3);

    mocks.applyLinks.mockResolvedValueOnce({ linked: 1, skipped: 0 });
    expect((await applyReceiptLinksAction({ ok: false, message: '' }, fd)).message).toBe(
      '1 S/N vinculado(s) automaticamente.',
    );
  });

  it('captura exceções e traduz mensagem', async () => {
    mocks.applyLinks.mockRejectedValueOnce(new Error('falhou'));
    const fd = new FormData();
    fd.set('serialNumbers', 'SN-1');
    expect(await applyReceiptLinksAction({ ok: false, message: '' }, fd)).toEqual({
      ok: false,
      message: 'falhou',
    });
  });
});
