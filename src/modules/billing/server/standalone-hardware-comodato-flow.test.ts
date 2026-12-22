import { describe, it, expect, vi, beforeEach } from 'vitest';
import { activateStandaloneComodatoHardware } from './comodato-hardware-activation-service';
import { evaluateRecordLocationGate } from './location-activation-guard';
import { assertHardwareHasActiveServiceOrCharge } from '@/modules/contracts/server/contract-item-hardware-activation-guard';

vi.mock('./location-activation-guard', () => ({
  evaluateRecordLocationGate: vi.fn(),
}));

vi.mock('@/modules/contracts/server/contract-inventory-activation-sync', () => ({
  syncInventoriesActivationStatus: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/server/audit', () => ({
  recordAudit: vi.fn().mockResolvedValue(undefined),
}));

describe('standalone hardware comodato activation (F41)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('ativa Painel Led avulso ao confirmar pagamento de comodato sem activationChargeId', async () => {
    vi.mocked(evaluateRecordLocationGate).mockResolvedValueOnce({ allowed: true, viaBypass: false });
    const update = vi.fn().mockResolvedValue({});
    const tx = {
      contractItem: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'ci-led-1', consumerAccountId: 'acc-1', serialNumber: 'LED-001',
          activationStatus: 'AGUARDANDO_PAGAMENTO', latitude: -23.5, longitude: -46.6,
          installationPoint: null, parentItem: null,
        }),
        update,
      },
    };

    const outcome = await activateStandaloneComodatoHardware(tx as never, {
      organizationId: 'org-1', comodatoChargeId: 'cmd-1', contractItemId: 'ci-led-1',
      activationChargeId: null, confirmedBy: 'SUPORTE_MANUAL',
      confirmationReason: 'Comodato pago', actorUserId: 'user-sup', now: new Date('2026-12-21T00:00:00Z'),
    });

    expect(outcome).toBe('ACTIVATED');
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ activationStatus: 'ATIVO' }),
    }));
  });

  it('ignora comodato ja vinculado a activationChargeId (ativado pela 1a licenca)', async () => {
    const outcome = await activateStandaloneComodatoHardware({} as never, {
      organizationId: 'org-1', comodatoChargeId: 'cmd-2', contractItemId: 'ci-cam-1',
      activationChargeId: 'chg-1', confirmedBy: 'GATEWAY',
      confirmationReason: null, actorUserId: null, now: new Date(),
    });
    expect(outcome).toBe('SKIPPED');
  });

  it('permite ativar nao-camera (PAINEL/TOTEM/CONECTIVIDADE) sem servico vinculado', async () => {
    const count = vi.fn();
    await expect(
      assertHardwareHasActiveServiceOrCharge({ contractItem: { count } } as never, {
        organizationId: 'org-1', consumerAccountId: 'acc-1', assetId: 'ci-led',
        equipmentKitId: null, activationChargeId: null,
        isHardware: true, hardwareCategory: 'PAINEL',
      }),
    ).resolves.toBeUndefined();
    expect(count).not.toHaveBeenCalled();
  });

  it('exige servico vinculado ao ativar camera sem cobranca', async () => {
    const count = vi.fn().mockResolvedValue(0);
    await expect(
      assertHardwareHasActiveServiceOrCharge({ contractItem: { count } } as never, {
        organizationId: 'org-1', consumerAccountId: 'acc-1', assetId: 'ci-cam',
        equipmentKitId: null, activationChargeId: null,
        isHardware: true, hardwareCategory: 'CAMERA',
      }),
    ).rejects.toThrow('câmera');
  });
});
