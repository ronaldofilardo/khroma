import { describe, expect, it, vi } from 'vitest';
import { confirmReceiptAction, dispatchToIntegratorAction, returnEquipmentAction } from './custody-actions';

const authMock = vi.hoisted(() => vi.fn().mockResolvedValue({ userId: 'u-1', role: 'GESTOR' }));
const dispatchMock = vi.hoisted(() => vi.fn());
const receiptMock = vi.hoisted(() => vi.fn());
const returnMock = vi.hoisted(() => vi.fn());
const detectMock = vi.hoisted(() => vi.fn());

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: authMock }));
vi.mock('./equipment-custody-service', () => ({
  dispatchHardwareFromGestor: dispatchMock,
  confirmHardwareReceipt: receiptMock,
  returnHardwareToGestor: returnMock,
}));
vi.mock('@/modules/contracts/server/receipt-link-read', () => ({ detectReceiptLinks: detectMock }));

describe('custody-actions (extra)', () => {
  it('dispatchToIntegratorAction valida campos, sucesso e erro', async () => {
    expect((await dispatchToIntegratorAction({ ok: false, message: '' }, new FormData())).ok).toBe(false);
    const noSerial = new FormData();
    noSerial.append('integratorOrgId', 'int-1');
    expect((await dispatchToIntegratorAction({ ok: false, message: '' }, noSerial)).ok).toBe(false);

    const ok = new FormData();
    ok.append('integratorOrgId', 'int-1');
    ok.append('serialNumbers', 'S1, S2');
    dispatchMock.mockResolvedValueOnce({ count: 2 });
    expect((await dispatchToIntegratorAction({ ok: false, message: '' }, ok)).ok).toBe(true);

    dispatchMock.mockRejectedValueOnce(new Error('Erro desp'));
    expect((await dispatchToIntegratorAction({ ok: false, message: '' }, ok)).ok).toBe(false);
  });

  it('confirmReceiptAction cobre vazio, GESTOR com reopened, INTEGRADOR com/sem erro de link e falha', async () => {
    expect((await confirmReceiptAction({ ok: false, message: '' }, new FormData())).ok).toBe(false);

    const gFd = new FormData();
    gFd.append('stage', 'GESTOR');
    gFd.append('serialNumbers', 'S1');
    receiptMock.mockResolvedValueOnce({ count: 1, reopenedRequests: [{ id: 'r-1' }] });
    expect((await confirmReceiptAction({ ok: false, message: '' }, gFd)).reopenedRequests).toHaveLength(1);

    const iFd = new FormData();
    iFd.append('stage', 'INTEGRADOR');
    iFd.append('serialNumbers', 'S1');
    receiptMock.mockResolvedValueOnce({ count: 1 });
    detectMock.mockResolvedValueOnce([{ serialNumber: 'S1' }]);
    expect((await confirmReceiptAction({ ok: false, message: '' }, iFd)).links).toHaveLength(1);

    receiptMock.mockResolvedValueOnce({ count: 1 });
    detectMock.mockRejectedValueOnce(new Error('sem link'));
    expect((await confirmReceiptAction({ ok: false, message: '' }, iFd)).message).toContain('manualmente');

    receiptMock.mockRejectedValueOnce(new Error('Erro rec'));
    expect((await confirmReceiptAction({ ok: false, message: '' }, iFd)).ok).toBe(false);
  });

  it('returnEquipmentAction valida serial, sucesso e erro', async () => {
    expect((await returnEquipmentAction({ ok: false, message: '' }, new FormData())).ok).toBe(false);
    const fd = new FormData();
    fd.append('serialNumber', 'S1');
    expect((await returnEquipmentAction({ ok: false, message: '' }, fd)).ok).toBe(true);
    returnMock.mockRejectedValueOnce(new Error('Erro dev'));
    expect((await returnEquipmentAction({ ok: false, message: '' }, fd)).ok).toBe(false);
  });
});
