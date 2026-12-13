import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getIntegratorAssetsAction } from './manager-asset-actions';
import { authenticateRequest } from '@/server/authenticate';
import { listIntegratorAssets } from '@/modules/hierarchy/server/manager-assets-service';
import type { Session } from '@/server/session';

vi.mock('@/server/authenticate', () => ({
  authenticateRequest: vi.fn(),
}));

vi.mock('@/modules/hierarchy/server/manager-assets-service', () => ({
  listIntegratorAssets: vi.fn(),
}));

const gestorSession: Session = {
  sessionId: 'sess-01',
  userId: 'user-01',
  organizationId: 'org-01',
  role: 'GESTOR',
  scope: 'GESTOR',
  email: 'gestor@khroma.com',
  expiresAt: new Date(Date.now() + 3600000),
};

describe('getIntegratorAssetsAction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('traduz erro interno para mensagem amigável sem expor detalhes técnicos', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue(gestorSession);
    vi.mocked(listIntegratorAssets).mockRejectedValue(new Error('SELECT * FROM secret_table failed'));

    const result = await getIntegratorAssetsAction('int-1');

    expect(result).toEqual({
      ok: false,
      error: 'Não foi possível concluir a operação. Tente novamente.',
    });
  });
});
