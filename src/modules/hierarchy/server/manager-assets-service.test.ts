import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import { listIntegratorAssets } from './manager-assets-service';

const harness = vi.hoisted(() => {
  const createModel = () => ({
    findMany: vi.fn(),
    findUnique: vi.fn(),
  });
  const tx = {
    organization: createModel(),
    contractItem: createModel(),
  };
  return { tx };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback) => callback(harness.tx)),
}));

function makeSession(role: 'SUPORTE' | 'GESTOR' | 'INTEGRADOR', orgId: string): Session {
  return {
    sessionId: 'session-1',
    userId: '11111111-1111-4111-8111-111111111111',
    organizationId: orgId,
    role,
    scope: scopeFromRole(role),
    email: 'test@khroma.local',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('manager-assets-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('falha com NotFoundError se integrador não existir', async () => {
    const session = makeSession('SUPORTE', 'org-sup');
    harness.tx.organization.findUnique.mockResolvedValue(null);

    await expect(listIntegratorAssets(session, 'non-existent-id')).rejects.toThrow(
      'Integrador não encontrado.',
    );
  });

  it('GESTOR é bloqueado ao tentar ver integrador de outro gestor', async () => {
    const session = makeSession('GESTOR', 'meu-gestor-id');
    harness.tx.organization.findUnique.mockResolvedValue({
      id: 'int-1',
      name: 'Integrador ABC',
      managerId: 'outro-gestor-id',
      manager: { id: 'outro-gestor-id', name: 'Outro Gestor' },
    });

    await expect(listIntegratorAssets(session, 'int-1')).rejects.toThrow(
      'Você não tem permissão para visualizar ativos deste integrador.',
    );
  });

  it('SUPORTE lista com sucesso e calcula totais de equipamentos e serviços', async () => {
    const session = makeSession('SUPORTE', 'org-sup');
    harness.tx.organization.findUnique.mockResolvedValue({
      id: 'int-1',
      name: 'Integrador Alfa',
      managerId: 'gestor-1',
      manager: { id: 'gestor-1', name: 'Gestor Norte' },
    });

    harness.tx.contractItem.findMany.mockResolvedValue([
      {
        id: 'item-1',
        description: 'Alarme Central 01',
        serialNumber: 'SN123456',
        status: 'LIGADO',
        enabledAt: new Date('2026-01-01T00:00:00Z'),
        disabledAt: null,
        latitude: -23.55052,
        longitude: -46.633308,
        accuracyMeters: 5.2,
        installedAt: new Date('2026-01-01T10:00:00Z'),
        addressSnapshot: 'Av. Paulista, 1000',
        product: { id: 'p-1', code: 'HW-ALM', name: 'Central Alarme', isHardware: true },
        consumerAccount: { id: 'acc-1', name: 'Condomínio Solar', kind: 'CONDOMINIO' },
        childServices: [
          {
            id: 'child-1',
            description: 'Monitoramento 24h',
            status: 'LIGADO',
            enabledAt: new Date('2026-01-01T00:00:00Z'),
            disabledAt: null,
            product: { id: 'p-2', code: 'SV-MON', name: 'Monitoramento' },
          },
        ],
      },
    ]);

    const result = await listIntegratorAssets(session, 'int-1');

    expect(result.integratorName).toBe('Integrador Alfa');
    expect(result.totalHardwares).toBe(1);
    expect(result.activeHardwares).toBe(1);
    expect(result.totalServices).toBe(1);
    expect(result.activeServices).toBe(1);
    const firstAsset = result.assets[0];
    expect(firstAsset).toBeDefined();
    expect(firstAsset?.serialNumber).toBe('SN123456');
    expect(firstAsset?.latitude).toBe(-23.55052);
    expect(firstAsset?.childServices[0]?.productName).toBe('Monitoramento');
  });
});
