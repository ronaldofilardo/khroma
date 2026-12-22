import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  canHardwareReceiveServices,
  isAppPersonalizationServiceCode,
} from '@/modules/contracts/domain/hardware-service-eligibility-rules';
import { assertParentCatalogMenu } from '@/modules/contracts/server/contract-item-menu-validation';
import {
  assertAppPersonalizationRules,
  findKitSharedServiceDuplicate,
  findStandaloneServiceDuplicate,
} from '@/modules/contracts/server/contract-item-duplicate-validation';
import { assertAccountHasEquipmentForStandaloneService } from '@/modules/contracts/server/contract-item-parent-validation';
import { syncProductHardwareLinksForMutation } from '@/modules/catalog/server/product-hardware-service-sync';

describe('camera-only services and duplicate guards (F41)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('permite servicos apenas em hardware de categoria CAMERA (Khroma ou terceiro)', () => {
    expect(canHardwareReceiveServices({ isHardware: true, hardwareCategory: 'CAMERA' })).toBe(true);
    expect(canHardwareReceiveServices({ isHardware: true, hardwareCategory: 'TOTEM' })).toBe(false);
    expect(canHardwareReceiveServices({ isHardware: true, hardwareCategory: 'CONECTIVIDADE' })).toBe(false);
    expect(canHardwareReceiveServices({ isHardware: true, hardwareCategory: 'PAINEL' })).toBe(false);
    expect(canHardwareReceiveServices({ isThirdPartyHardware: true, thirdPartyCategory: 'CAMERA' })).toBe(true);
    expect(canHardwareReceiveServices({ isThirdPartyHardware: true, thirdPartyCategory: 'OUTRO' })).toBe(false);
    expect(isAppPersonalizationServiceCode('KMS-0101')).toBe(true);
  });

  it('bloqueia vinculacao de servico em equipamento de terceiro que nao seja camera', async () => {
    await expect(
      assertParentCatalogMenu({} as never, {
        isThirdPartyHardware: true, thirdPartyCategory: 'OUTRO', productId: null, product: null,
      }, { id: 'srv-1', code: 'KMS-0104', name: 'Vigilancia' }),
    ).rejects.toThrow('Somente câmeras');
  });

  it('bloqueia KMS-0101 em camera individual, kit ou duplicado na mesma conta', async () => {
    await expect(
      assertAppPersonalizationRules({} as never, {
        consumerAccountId: 'acc-1',
        service: { id: 'srv-app', code: 'KMS-0101', name: 'Personalizacao de APP' },
        parentItemId: 'cam-1',
        equipmentKitId: null,
      }),
    ).rejects.toThrow('nível do cliente');

    const tx = { contractItem: { findFirst: vi.fn().mockResolvedValue({ id: 'ci-existing' }) } };
    await expect(
      assertAppPersonalizationRules(tx as never, {
        consumerAccountId: 'acc-1',
        service: { id: 'srv-app', code: 'KMS-0101', name: 'Personalizacao de APP' },
        parentItemId: null,
        equipmentKitId: null,
      }),
    ).rejects.toThrow('já está contratada');
  });

  it('permite KMS-0101 avulso em conta apenas com Painel ou Totem', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'hw-led' });
    const tx = { contractItem: { findFirst } };

    await expect(
      assertAccountHasEquipmentForStandaloneService(tx as never, { isHardware: false, code: 'KMS-0101' }, undefined, 'acc-1'),
    ).resolves.toBeUndefined();
    expect(findFirst).toHaveBeenCalledTimes(1);
  });

  it('detecta duplicidade de servico avulso e de servico compartilhado do kit', async () => {
    const tx = { contractItem: { findFirst: vi.fn().mockResolvedValue({ id: 'dup-1' }) } };
    expect(await findStandaloneServiceDuplicate(tx as never, 'acc-1', 'srv-1')).toBe(true);
    expect(await findKitSharedServiceDuplicate(tx as never, 'kit-1', 'srv-1')).toBe(true);
  });

  it('impede vincular servicos a produto nao-camera no catalogo', async () => {
    await expect(
      syncProductHardwareLinksForMutation({} as never, {
        mode: 'create', isHardware: true, hardwareCategory: 'TOTEM',
        productId: 'prod-totem', baseServiceIds: ['srv-1'],
      }),
    ).rejects.toThrow('Somente câmeras');
  });
});
