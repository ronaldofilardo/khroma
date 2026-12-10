import { describe, expect, it, vi } from 'vitest';
import { createEquipmentRequestAction } from './equipment-request-actions';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/server/authenticate', () => ({
  authenticateRequest: vi.fn().mockResolvedValue({
    sessionId: 'sess-1', userId: 'user-1', organizationId: 'org-int-1',
    role: 'INTEGRADOR', scope: 'INTEGRADOR', email: 'int@khroma.com', expiresAt: new Date(Date.now() + 3600000),
  }),
}));
vi.mock('./equipment-request-service', () => ({
  createEquipmentRequest: vi.fn(),
  updateEquipmentRequestStatus: vi.fn(),
}));
vi.mock('./equipment-request-escalation-service', () => ({
  escalateEquipmentRequestToSuporte: vi.fn(),
}));

describe('createEquipmentRequestAction', () => {
  it('rejeita quantidade ausente, zero ou não inteira via Zod', async () => {
    const zeroForm = new FormData();
    zeroForm.set('productId', 'prod-1');
    zeroForm.set('quantity', '0');

    const invalidForm = new FormData();
    invalidForm.set('productId', 'prod-1');
    invalidForm.set('quantity', 'abc');

    const zeroResult = await createEquipmentRequestAction({ ok: false, message: '' }, zeroForm);
    const invalidResult = await createEquipmentRequestAction({ ok: false, message: '' }, invalidForm);

    expect(zeroResult.ok).toBe(false);
    expect(zeroResult.message).toContain('Quantidade');
    expect(invalidResult.ok).toBe(false);
  });
});
