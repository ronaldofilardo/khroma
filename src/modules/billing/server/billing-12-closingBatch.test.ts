import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { buildSession } from './billing-test-data';
import { ConflictError } from '@/server/errors';

const batchMocks = vi.hoisted(() => ({
  generateClosingReport: vi.fn(),
}));

vi.mock('./closing-report-generation-service', () => ({
  generateClosingReport: batchMocks.generateClosingReport,
}));

import { generateAllClosingReports } from './closing-report-batch-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.clearAllMocks();
});

describe('generateAllClosingReports', () => {
  it('gera para elegíveis e registra falhas de negócio em skipped sem parar o lote', async () => {
    harness.tx.organization.findMany.mockResolvedValue([
      { id: 'org-ok', name: 'Integrador OK' },
      { id: 'org-skip', name: 'Integrador Travado' },
    ]);
    batchMocks.generateClosingReport
      .mockResolvedValueOnce({ id: 'rep-1' })
      .mockRejectedValueOnce(new ConflictError('Contestação aberta.'));

    const result = await generateAllClosingReports(buildSession('SUPORTE'), { period: '2026-11' });

    expect(result.generated).toEqual(['org-ok']);
    expect(result.skipped).toEqual([
      { integratorId: 'org-skip', name: 'Integrador Travado', reason: 'Contestação aberta.' },
    ]);
  });

  it('recusa chamada de papel diferente de SUPORTE', async () => {
    await expect(
      generateAllClosingReports(buildSession('INTEGRADOR'), { period: '2026-11' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
