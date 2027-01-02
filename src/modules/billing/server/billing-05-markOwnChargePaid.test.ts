import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, ACCOUNT_ID, CHARGE_ID, buildSession } from './billing-test-data';
import { markOwnChargePaid } from './consumer-charge-mark-paid-service';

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

describe('markOwnChargePaid (Quitação manual de canal próprio)', () => {
  it('quita cobrança OWN de ciclo seguinte e libera os blocos da conta', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      channel: 'OWN',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });
    harness.tx.charge.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    harness.tx.charge.updateMany.mockResolvedValue({ count: 1 });
    harness.tx.accessBlock.findMany.mockResolvedValue([{ id: 'block-1', reason: 'Motivo antigo' }]);
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.update.mockResolvedValue({});

    const result = await markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID });

    expect(result.status).toBe('PAGA');
    expect(harness.tx.charge.updateMany).toHaveBeenCalledWith({
      where: {
        id: CHARGE_ID,
        organizationId: 'org-1',
        status: { in: ['EMITIDA', 'VENCIDA'] },
        deletedAt: null,
      },
      data: { status: 'PAGA', paidAt: FROZEN_NOW },
    });
    expect(harness.tx.accessBlock.update).toHaveBeenCalledWith({
      where: { id: 'block-1', organizationId: 'org-1' },
      data: { endedAt: FROZEN_NOW },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'RELEASE_ACCESS' }),
    });
    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        after: expect.objectContaining({ releasedBlocks: 1, activatedItems: 0 }),
      }),
    });
  });

  it('recusa quitação direta da 1ª licença: fluxo manual em duas etapas', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      channel: 'OWN',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });
    harness.tx.charge.count.mockResolvedValue(0);

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message:
        'A 1ª licença segue o fluxo manual: informe o pagamento para o SUPORTE confirmar a ativação.',
    });
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('recusa canal Asaas: quitação chega pelo webhook', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      channel: 'ASAAS',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Canal Asaas: a quitação chega automaticamente pelo webhook.',
    });
  });

  it('recusa quitação de cobrança fora de aberto', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'PAGA',
      channel: 'OWN',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
    });

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Cobrança não está em aberto.',
    });
  });

  it('recusa cobrança inexistente', async () => {
    harness.tx.charge.findFirst.mockResolvedValue(null);

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Cobrança não encontrada.',
    });
  });

  it('valida o identificador da cobrança', async () => {
    await expect(markOwnChargePaid(buildSession(), { chargeId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para quitação.',
    });
    expect(harness.permissions).toEqual([]);
  });
});
