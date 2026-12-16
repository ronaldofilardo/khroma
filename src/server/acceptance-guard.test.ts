import { beforeEach, describe, expect, it } from 'vitest';
import { harness } from '@/modules/billing/server/billing-test-harness';
import { buildSession } from '@/modules/billing/server/billing-test-data';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { assertAcceptancesUpToDate } from './acceptance-guard';

const VERSION_ID = 'aaaaaaaa-1111-4111-8111-111111111111';
const currentVersions = [
  { id: VERSION_ID, version: '2.0', content: 'Termos', document: { type: 'TERMOS_DE_USO', title: 'Termos de uso' } },
];
const tx = () => harness.tx as unknown as TenantTransaction;

beforeEach(() => {
  harness.tx = harness.createTx();
});

describe('assertAcceptancesUpToDate (bloqueio no servidor)', () => {
  it('bloqueia operação de negócio de integrador sem aceite vigente', async () => {
    harness.tx.legalDocumentVersion.findMany.mockResolvedValue(currentVersions);
    harness.tx.acceptance.findMany.mockResolvedValue([]);

    await expect(
      assertAcceptancesUpToDate(tx(), buildSession('INTEGRADOR'), 'conta:manage'),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', name: 'AcceptanceRequiredError' });
  });

  it('libera quando o aceite está em dia', async () => {
    harness.tx.legalDocumentVersion.findMany.mockResolvedValue(currentVersions);
    harness.tx.acceptance.findMany.mockResolvedValue([{ versionId: VERSION_ID }]);

    await expect(
      assertAcceptancesUpToDate(tx(), buildSession('GESTOR'), 'lead:read'),
    ).resolves.toBeUndefined();
    expect(harness.tx.legalDocumentVersion.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ select: { id: true } }),
    );
  });

  it('não bloqueia permissões isentas, como sair da sessão', async () => {
    await expect(
      assertAcceptancesUpToDate(tx(), buildSession('INTEGRADOR'), 'session:revoke'),
    ).resolves.toBeUndefined();
    expect(harness.tx.legalDocumentVersion.findMany).not.toHaveBeenCalled();
  });

  it('não bloqueia o SUPORTE', async () => {
    await expect(
      assertAcceptancesUpToDate(tx(), buildSession('SUPORTE'), 'conta:manage'),
    ).resolves.toBeUndefined();
    expect(harness.tx.legalDocumentVersion.findMany).not.toHaveBeenCalled();
  });
});
