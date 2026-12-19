import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from '@/modules/billing/server/billing-test-harness';
import { buildSession } from '@/modules/billing/server/billing-test-data';
import { listAcceptanceAuditHistory } from './acceptance-audit-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.clearAllMocks();
});

describe('listAcceptanceAuditHistory', () => {
  it('lista o histórico enriquecido em lote para o SUPORTE sem N+1', async () => {
    harness.tx.acceptance.findMany.mockResolvedValue([
      {
        id: 'acc-1',
        userId: 'user-a',
        subjectEmail: 'ana@khroma.app',
        ipAddress: '189.10.20.30',
        proofHmac: 'abcdef1234567890abcdef',
        snapshotSha256: 'hash-snap',
        acceptedAt: new Date('2026-12-19T12:00:00Z'),
        version: {
          version: '1.1',
          document: { type: 'CONTRATO_INTEGRADOR', title: 'Contrato (c)' },
        },
      },
    ]);
    harness.tx.user.findMany.mockResolvedValue([
      {
        id: 'user-a',
        fullName: 'Ana Silva',
        role: 'INTEGRADOR',
        organization: { name: 'Integradora Alfa' },
      },
    ]);

    const rows = await listAcceptanceAuditHistory(buildSession('SUPORTE'));

    expect(harness.tx.user.findMany).toHaveBeenCalledTimes(1);
    expect(rows).toEqual([
      {
        id: 'acc-1',
        acceptedAt: '2026-12-19T12:00:00.000Z',
        subjectEmail: 'ana@khroma.app',
        userName: 'Ana Silva',
        userRole: 'INTEGRADOR',
        organizationName: 'Integradora Alfa',
        documentType: 'CONTRATO_INTEGRADOR',
        documentTitle: 'Contrato (c)',
        documentVersion: '1.1',
        ipAddress: '189.10.20.30',
        proofHmacShort: 'abcdef123456',
        hasCommercialSnapshot: true,
      },
    ]);
  });

  it('recusa acesso à auditoria para GESTOR', async () => {
    await expect(listAcceptanceAuditHistory(buildSession('GESTOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(harness.tx.acceptance.findMany).not.toHaveBeenCalled();
  });
});
