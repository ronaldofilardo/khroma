import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { assertIntegratorEligibleForCustody } from './integrator-custody-guard';

function makeTx(users: { role: string }[], childCount: number) {
  return {
    user: { findMany: vi.fn().mockResolvedValueOnce(users) },
    organization: { count: vi.fn().mockResolvedValueOnce(childCount) },
  } as unknown as TenantTransaction;
}

describe('assertIntegratorEligibleForCustody', () => {
  it.each([
    ['com usuário GESTOR', [{ role: 'GESTOR' }, { role: 'INTEGRADOR' }], 0],
    ['com integradores filhos', [{ role: 'INTEGRADOR' }], 1],
    ['sem usuário INTEGRADOR', [{ role: 'FUNCIONARIO' }], 0],
  ])('rejeita organização %s', async (_label, users, children) => {
    await expect(assertIntegratorEligibleForCustody(makeTx(users, children), 'org-1')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });

  it('permite integrador válido sem filhos nem gestor', async () => {
    await expect(
      assertIntegratorEligibleForCustody(makeTx([{ role: 'INTEGRADOR' }], 0), 'org-1'),
    ).resolves.toBeUndefined();
  });
});
