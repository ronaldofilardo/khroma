import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { buildSession, FROZEN_NOW } from './billing-test-data';
import { listSupportBilling } from './support-billing';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  harness.systemCalls = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('listSupportBilling (Visão do SUPORTE)', () => {
  it('devolve relatórios, cobranças, taxas e nomes de organização', async () => {
    harness.tx.closingReport.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.operationalFeeEntry.findMany.mockResolvedValue([]);
    harness.tx.organization.findMany.mockResolvedValue([
      { id: 'org-1', name: 'Integrador Alpha' },
      { id: 'org-2', name: 'Integrador Beta' },
    ]);

    const result = await listSupportBilling(buildSession('SUPORTE'));

    expect(result.reports).toEqual([]);
    expect(result.charges).toEqual([]);
    expect(result.feeEntries).toEqual([]);
    expect(result.orgNames).toEqual({
      'org-1': 'Integrador Alpha',
      'org-2': 'Integrador Beta',
    });
    expect(harness.permissions).toEqual(['billing:read']);
  });

  it('filtra cobranças excluídas na leitura', async () => {
    harness.tx.closingReport.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.operationalFeeEntry.findMany.mockResolvedValue([]);
    harness.tx.organization.findMany.mockResolvedValue([]);

    await listSupportBilling(buildSession('SUPORTE'));

    expect(harness.tx.charge.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { deletedAt: null, channel: { not: 'INTEGRADOR_ASAAS' } },
      }),
    );
  });

  it('recusa escopo que não é SUPORTE', async () => {
    await expect(listSupportBilling(buildSession('INTEGRADOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Acesso exclusivo do SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:read', async () => {
    await expect(listSupportBilling(buildSession('COORDENADOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
    expect(harness.permissions).toEqual([]);
  });
});
