import { describe, expect, it, vi } from 'vitest';
import { assembleKitAction, verifyKitAction } from './kit-actions';

const authMock = vi.hoisted(() => vi.fn().mockResolvedValue({ userId: 'u-1', role: 'SUPORTE' }));
const assembleMock = vi.hoisted(() => vi.fn());
const verifyMock = vi.hoisted(() => vi.fn());
const detectMock = vi.hoisted(() => vi.fn());

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: authMock }));
vi.mock('./equipment-kit-assembly-service', () => ({ assembleAndDispatchKit: assembleMock }));
vi.mock('./equipment-kit-receipt-service', () => ({ verifyAndAcceptKit: verifyMock }));
vi.mock('@/modules/contracts/server/receipt-link-read', () => ({ detectReceiptLinks: detectMock }));

describe('kit-actions', () => {
  it('assembleKitAction retorna sucesso e trata erro', async () => {
    const fd = new FormData();
    fd.append('parentSerial', 'PAI-1');
    fd.append('componentSerialsJson', JSON.stringify(['C1', 'C2']));
    fd.append('integratorOrgId', 'int-1');
    fd.append('requestId', 'req-1');
    fd.append('consumerAccountId', 'ca-1');
    fd.append('transportInvoiceNumber', 'NF-1');

    assembleMock.mockResolvedValueOnce({ parentSerial: 'PAI-1', componentCount: 2 });
    expect((await assembleKitAction({ ok: false, message: '' }, fd)).ok).toBe(true);

    assembleMock.mockRejectedValueOnce(new Error('Erro kit'));
    expect((await assembleKitAction({ ok: false, message: '' }, fd)).ok).toBe(false);
  });

  it('verifyKitAction retorna links, tolera falha de detecção e trata erro', async () => {
    const fd = new FormData();
    fd.append('parentSerial', 'PAI-1');
    fd.append('scannedSerialsJson', JSON.stringify(['C1']));

    verifyMock.mockResolvedValueOnce({ parentSerial: 'PAI-1', verifiedCount: 2, allSerials: ['PAI-1', 'C1'], nextConsumer: { id: 'ca-1', name: 'Cli' } });
    detectMock.mockResolvedValueOnce([{ serialNumber: 'PAI-1' }]);
    const okWithLinks = await verifyKitAction({ ok: false, message: '' }, fd);
    expect(okWithLinks.ok).toBe(true);
    expect(okWithLinks.links).toHaveLength(1);

    verifyMock.mockResolvedValueOnce({ parentSerial: 'PAI-1', verifiedCount: 2, allSerials: ['PAI-1'] });
    detectMock.mockRejectedValueOnce(new Error('sem link'));
    const okWithWarn = await verifyKitAction({ ok: false, message: '' }, fd);
    expect(okWithWarn.message).toContain('manualmente');

    verifyMock.mockRejectedValueOnce(new Error('Falha verify'));
    expect((await verifyKitAction({ ok: false, message: '' }, fd)).ok).toBe(false);
  });
});
