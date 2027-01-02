import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { openBlock, releaseBlocks } from './access-block-service';
import type { TenantTransaction } from '@/server/tenant-transaction';

const xeqmateMock = vi.hoisted(() => ({ emitXeqmateSignalsForScope: vi.fn(async () => 0) }));
vi.mock('@/modules/equipment/server/xeqmate-signal-emitter', () => xeqmateMock);

beforeEach(() => {
  harness.tx = harness.createTx();
  xeqmateMock.emitXeqmateSignalsForScope.mockClear();
  harness.tx.auditLog.create.mockResolvedValue({});
  harness.tx.equipmentInventory.updateMany.mockResolvedValue({});
  harness.tx.contractItem.update.mockResolvedValue({});
});

describe('access-block-service — hierarquia CONTA vs INTEGRADOR (D-21)', () => {
  it('não reativa itens nem emite ACCESS_RELEASED quando CONTA é paga com INTEGRADOR bloqueado', async () => {
    harness.tx.accessBlock.findMany.mockResolvedValue([{ id: 'block-c', reason: 'Atraso' }]);
    harness.tx.accessBlock.findFirst.mockResolvedValue({ id: 'block-int' });
    harness.tx.accessBlock.update.mockResolvedValue({});

    const released = await releaseBlocks(harness.tx as unknown as TenantTransaction, 'org-1', {
      scope: 'CONTA', consumerAccountId: 'acc-1', reason: 'Conta quitada',
    });

    expect(released).toBe(1);
    expect(harness.tx.accessBlock.update).toHaveBeenCalledTimes(1);
    expect(harness.tx.contractItem.findMany).not.toHaveBeenCalled();
    expect(xeqmateMock.emitXeqmateSignalsForScope).not.toHaveBeenCalled();
  });

  it('ao abrir bloqueio INTEGRADOR, bloqueia itens ativos de todas as contas da organização', async () => {
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.create.mockResolvedValue({ id: 'block-int' });
    harness.tx.contractItem.findMany
      .mockResolvedValueOnce([{ consumerAccountId: 'acc-1' }, { consumerAccountId: 'acc-2' }])
      .mockResolvedValueOnce([{ id: 'item-1', serialNumber: 'SN-1', parentItem: null }])
      .mockResolvedValueOnce([{ id: 'item-2', serialNumber: 'SN-2', parentItem: null }]);

    await openBlock(harness.tx as unknown as TenantTransaction, 'org-1', {
      scope: 'INTEGRADOR', consumerAccountId: null, reason: 'Fechamento vencido',
    });

    expect(harness.tx.contractItem.update).toHaveBeenCalledTimes(2);
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: 'item-1', organizationId: 'org-1' }, data: { activationStatus: 'BLOQUEADO' },
    });
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: 'item-2', organizationId: 'org-1' }, data: { activationStatus: 'BLOQUEADO' },
    });
  });

  it('ao liberar INTEGRADOR, reativa apenas contas sem bloqueio CONTA aberto', async () => {
    harness.tx.accessBlock.findMany
      .mockResolvedValueOnce([{ id: 'block-int', reason: 'Fechamento' }])
      .mockResolvedValueOnce([{ consumerAccountId: 'acc-blocked' }]);
    harness.tx.accessBlock.update.mockResolvedValue({});
    harness.tx.contractItem.findMany
      .mockResolvedValueOnce([{ consumerAccountId: 'acc-blocked' }, { consumerAccountId: 'acc-ok' }])
      .mockResolvedValueOnce([{ id: 'item-ok', serialNumber: 'SN-OK', parentItem: null }]);

    const released = await releaseBlocks(harness.tx as unknown as TenantTransaction, 'org-1', {
      scope: 'INTEGRADOR', consumerAccountId: null, reason: 'Fechamento quitado',
    });

    expect(released).toBe(1);
    expect(harness.tx.contractItem.update).toHaveBeenCalledTimes(1);
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: 'item-ok', organizationId: 'org-1' }, data: { activationStatus: 'ATIVO' },
    });
    expect(xeqmateMock.emitXeqmateSignalsForScope).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ consumerAccountId: 'acc-ok', authorized: true, trigger: 'ACCESS_RELEASED' }),
    );
  });

  it('não sincroniza itens quando não há bloqueio aberto para encerrar', async () => {
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const released = await releaseBlocks(harness.tx as unknown as TenantTransaction, 'org-1', {
      scope: 'CONTA', consumerAccountId: 'acc-1', reason: 'Sem bloqueio',
    });

    expect(released).toBe(0);
    expect(harness.tx.contractItem.findMany).not.toHaveBeenCalled();
    expect(xeqmateMock.emitXeqmateSignalsForScope).not.toHaveBeenCalled();
  });
});
