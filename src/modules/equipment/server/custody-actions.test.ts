import { describe, expect, it, vi } from 'vitest';
import { dispatchToIntegratorAction } from './custody-actions';

const revalidatePathMock = vi.fn();
const dispatchHardwareMock = vi.fn();

vi.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock('@/server/authenticate', () => ({
  authenticateRequest: vi.fn().mockResolvedValue({
    sessionId: 'sess-1', userId: 'user-1', organizationId: 'org-gestor',
    role: 'GESTOR', scope: 'GESTOR', email: 'gestor@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  }),
}));

vi.mock('./equipment-custody-service', () => ({
  dispatchHardwareFromGestor: (...args: unknown[]) => dispatchHardwareMock(...args),
  confirmHardwareReceipt: vi.fn(),
  returnHardwareToGestor: vi.fn(),
}));

vi.mock('@/modules/contracts/server/receipt-link-read', () => ({
  detectReceiptLinks: vi.fn().mockResolvedValue([]),
}));

describe('dispatchToIntegratorAction', () => {
  it('usa contagem real deduplicada e revalida /painel/distribuicao', async () => {
    dispatchHardwareMock.mockResolvedValue({ count: 1 });
    const formData = new FormData();
    formData.set('integratorOrgId', 'org-integ-1');
    formData.set('serialNumbers', 'SN-1, SN-1');

    const state = await dispatchToIntegratorAction({ ok: false, message: '' }, formData);

    expect(state).toEqual({ ok: true, message: '1 equipamento(s) despachado(s) em trânsito.' });
    expect(revalidatePathMock).toHaveBeenCalledWith('/painel/distribuicao');
    expect(revalidatePathMock).toHaveBeenCalledWith('/painel/equipamentos');
    expect(revalidatePathMock).toHaveBeenCalledWith('/painel/consumidores');
  });
});
