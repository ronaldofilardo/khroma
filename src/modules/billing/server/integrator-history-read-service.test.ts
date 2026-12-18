import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from './billing-test-harness';
import { buildSession, FROZEN_NOW } from './billing-test-data';
import { getIntegratorHistory } from './integrator-history-read-service';

const INTEGRATOR_ID = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  (harness.tx as Record<string, unknown>).equipmentRequest = {
    count: harness.tx.charge.count,
    findMany: harness.tx.charge.findMany,
  };
  (harness.tx as Record<string, unknown>).equipmentMovement = {
    findMany: harness.tx.charge.findMany,
  };
});

describe('getIntegratorHistory', () => {
  it('bloqueia acesso de papéis diferentes de SUPORTE', async () => {
    await expect(
      getIntegratorHistory(buildSession('GESTOR'), { integratorId: INTEGRATOR_ID }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('retorna NotFoundError quando organização não é integrador (anti-IDOR)', async () => {
    harness.tx.organization.findFirst.mockResolvedValue(null);

    await expect(
      getIntegratorHistory(buildSession('SUPORTE'), { integratorId: INTEGRATOR_ID }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('retorna cabeçalho e auditoria paginada para SUPORTE', async () => {
    harness.tx.organization.findFirst.mockResolvedValue({
      id: INTEGRATOR_ID,
      name: 'Integrador Alfa',
      inCustody: false,
      settlementDay: 12,
      manager: { name: 'Gestor Sul' },
      users: [{ fullName: 'João', email: 'j@a.com', role: 'INTEGRADOR', status: 'ACTIVE' }],
    });
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.auditLog.count.mockResolvedValue(1);
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.closingReport.count.mockResolvedValue(0);
    harness.tx.accessBlock.count.mockResolvedValue(0);
    harness.tx.auditLog.findMany.mockResolvedValue([
      {
        id: 'aud-1',
        action: 'GENERATE_CLOSING_REPORT',
        entityType: 'ClosingReport',
        entityId: 'rep-1',
        createdAt: FROZEN_NOW,
        before: null,
        after: { version: 1 },
      },
    ]);

    const result = await getIntegratorHistory(buildSession('SUPORTE'), {
      integratorId: INTEGRATOR_ID,
      tab: 'auditoria',
      page: 1,
    });

    expect(result.header).toMatchObject({ id: INTEGRATOR_ID, settlementDay: 12, managerName: 'Gestor Sul' });
    expect(result.auditRows).toHaveLength(1);
    expect(result.auditRows[0]?.action).toBe('GENERATE_CLOSING_REPORT');
  });
});
