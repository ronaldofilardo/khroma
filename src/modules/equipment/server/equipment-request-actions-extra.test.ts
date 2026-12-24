import { describe, expect, it, vi } from 'vitest';
import { createEquipmentRequestAction, resolveEquipmentRequestAction } from './equipment-request-actions';

const authMock = vi.hoisted(() => vi.fn().mockResolvedValue({ userId: 'u-1', role: 'INTEGRADOR' }));
const createMock = vi.hoisted(() => vi.fn());
const escalateMock = vi.hoisted(() => vi.fn());
const updateStatusMock = vi.hoisted(() => vi.fn());

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/authenticate', () => ({ authenticateRequest: authMock }));
vi.mock('./equipment-request-service', () => ({ createEquipmentRequest: createMock }));
vi.mock('./equipment-request-escalation-service', () => ({ escalateEquipmentRequestToSuporte: escalateMock }));
vi.mock('./equipment-request-status-service', () => ({ updateEquipmentRequestStatusWithRelease: updateStatusMock }));

describe('equipment-request-actions (extra)', () => {
  it('valida quantidade/produto e cobre pedido comum, kit, escalonamento e erro', async () => {
    const badQty = new FormData();
    badQty.append('quantity', '0');
    expect((await createEquipmentRequestAction({ ok: false, message: '' }, badQty)).ok).toBe(false);

    const noProd = new FormData();
    noProd.append('quantity', '2');
    expect((await createEquipmentRequestAction({ ok: false, message: '' }, noProd)).ok).toBe(false);

    const normal = new FormData();
    normal.append('productId', 'p-1');
    normal.append('quantity', '2');
    createMock.mockResolvedValueOnce({ requestCode: 'REQ-1' });
    expect((await createEquipmentRequestAction({ ok: false, message: '' }, normal)).message).toContain('REQ-1');

    const kit = new FormData();
    kit.append('productId', 'p-1');
    kit.append('quantity', '1');
    kit.append('isKit', 'true');
    createMock.mockResolvedValueOnce({ requestCode: 'KIT-1' });
    expect((await createEquipmentRequestAction({ ok: false, message: '' }, kit)).message).toContain('kit');

    const esc = new FormData();
    esc.append('productId', 'p-1');
    esc.append('quantity', '1');
    esc.append('originRequestId', 'orig-1');
    escalateMock.mockResolvedValueOnce({ requestCode: 'ESC-1' });
    expect((await createEquipmentRequestAction({ ok: false, message: '' }, esc)).message).toContain('Suporte Central');

    createMock.mockRejectedValueOnce(new Error('Falha'));
    expect((await createEquipmentRequestAction({ ok: false, message: '' }, normal)).ok).toBe(false);
  });

  it('resolveEquipmentRequestAction cobre validações, recusa, cancelamento e erro', async () => {
    expect((await resolveEquipmentRequestAction({ ok: false, message: '' }, new FormData())).ok).toBe(false);

    const badStatus = new FormData();
    badStatus.append('requestId', 'r-1');
    badStatus.append('status', 'ATENDIDO');
    expect((await resolveEquipmentRequestAction({ ok: false, message: '' }, badStatus)).ok).toBe(false);

    const refuse = new FormData();
    refuse.append('requestId', 'r-1');
    refuse.append('status', 'RECUSADO');
    expect((await resolveEquipmentRequestAction({ ok: false, message: '' }, refuse)).message).toContain('recusada');

    const cancel = new FormData();
    cancel.append('requestId', 'r-1');
    cancel.append('status', 'CANCELADO');
    expect((await resolveEquipmentRequestAction({ ok: false, message: '' }, cancel)).message).toContain('cancelada');

    updateStatusMock.mockRejectedValueOnce(new Error('Erro resolve'));
    expect((await resolveEquipmentRequestAction({ ok: false, message: '' }, cancel)).ok).toBe(false);
  });
});
