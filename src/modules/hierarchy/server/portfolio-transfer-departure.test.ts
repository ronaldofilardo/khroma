import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { departOriginManagerTeam } from './portfolio-transfer-departure';

const mocks = vi.hoisted(() => ({
  userUpdateMany: vi.fn(),
  sessionUpdateMany: vi.fn(),
}));

const tx = {
  user: { updateMany: mocks.userUpdateMany },
  session: { updateMany: mocks.sessionUpdateMany },
} as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('departOriginManagerTeam', () => {
  it('desliga GESTOR e COORDENADOR e revoga sessões ativas da origem', async () => {
    await departOriginManagerTeam(tx, 'org-old-mgr');

    expect(mocks.userUpdateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-old-mgr', role: { in: ['GESTOR', 'COORDENADOR'] } },
      data: { status: 'DEPARTED' },
    });
    expect(mocks.sessionUpdateMany).toHaveBeenCalledWith({
      where: {
        user: { organizationId: 'org-old-mgr', role: { in: ['GESTOR', 'COORDENADOR'] } },
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('funciona com mock mínimo sem tabela session', async () => {
    const minimalTx = { user: { updateMany: mocks.userUpdateMany } } as unknown as TenantTransaction;
    await departOriginManagerTeam(minimalTx, 'org-old-mgr');
    expect(mocks.userUpdateMany).toHaveBeenCalledTimes(1);
    expect(mocks.sessionUpdateMany).not.toHaveBeenCalled();
  });
});
