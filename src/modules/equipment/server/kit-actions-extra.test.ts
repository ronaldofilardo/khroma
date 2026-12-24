import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authenticate: vi.fn(),
  revalidate: vi.fn(),
  assemble: vi.fn(),
  verify: vi.fn(),
  detectLinks: vi.fn(),
  formatError: vi.fn((err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)),
}));

vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: mocks.authenticate }));
vi.mock('./equipment-kit-assembly-service', () => ({ assembleAndDispatchKit: mocks.assemble }));
vi.mock('./equipment-kit-receipt-service', () => ({ verifyAndAcceptKit: mocks.verify }));
vi.mock('@/modules/contracts/server/receipt-link-read', () => ({ detectReceiptLinks: mocks.detectLinks }));
vi.mock('./equipment-action-error', () => ({
  formatEquipmentActionError: mocks.formatError,
  safeParseJsonArray: (raw: string) => JSON.parse(raw),
}));

import { assembleKitAction, verifyKitAction } from './kit-actions';

describe('kit-actions extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.authenticate.mockResolvedValue({ userId: 'u-1', role: 'INTEGRADOR' });
  });

  it('monta kit e trata falha na montagem', async () => {
    mocks.assemble.mockResolvedValueOnce({ parentSerial: 'SN-P', componentCount: 2 });
    const fd = new FormData();
    fd.set('parentSerial', 'SN-P');
    fd.set('componentSerialsJson', '["SN-1","SN-2"]');
    fd.set('integratorOrgId', 'int-1');
    fd.set('transportInvoiceNumber', ' NF-5 ');
    expect((await assembleKitAction({ ok: false, message: '' }, fd)).ok).toBe(true);

    mocks.assemble.mockRejectedValueOnce(new Error('erro kit'));
    expect(await assembleKitAction({ ok: false, message: '' }, fd)).toEqual({ ok: false, message: 'erro kit' });
  });

  it('confere kit com links detectados, com aviso de erro e com exceção principal', async () => {
    const fd = new FormData();
    fd.set('parentSerial', 'SN-P');
    fd.set('scannedSerialsJson', '["SN-1"]');

    mocks.verify.mockResolvedValueOnce({
      parentSerial: 'SN-P', verifiedCount: 2, allSerials: ['SN-P', 'SN-1'], nextConsumer: { id: 'c-1', name: 'Cli' },
    });
    mocks.detectLinks.mockResolvedValueOnce([{ serialNumber: 'SN-1' }]);
    const okRes = await verifyKitAction({ ok: false, message: '' }, fd);
    expect(okRes.ok).toBe(true);
    expect(okRes.links).toHaveLength(1);
    expect(okRes.nextConsumer).toEqual({ id: 'c-1', name: 'Cli' });

    mocks.verify.mockResolvedValueOnce({ parentSerial: 'SN-P', verifiedCount: 1, allSerials: ['SN-P'] });
    mocks.detectLinks.mockRejectedValueOnce(new Error('lookup fail'));
    const warnRes = await verifyKitAction({ ok: false, message: '' }, fd);
    expect(warnRes.message).toContain('manualmente');

    mocks.verify.mockRejectedValueOnce(new Error('falha verify'));
    expect(await verifyKitAction({ ok: false, message: '' }, fd)).toEqual({ ok: false, message: 'falha verify' });
  });
});
