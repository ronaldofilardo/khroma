import { describe, expect, it } from 'vitest';
import { calculateKitStockBreakdown } from './kit-stock-shortage-rules';

const baseRequest = {
  quantity: 2,
  kitCamerasCount: 3,
  product: { id: 'prod-totem', code: 'TOT-1', name: 'Totem' },
  kitCameraProduct: { id: 'prod-cam', code: 'CAM-1', name: 'Câmera Bullet' },
  _count: { fulfillments: 0 },
};

const makeUnit = (status: string, id: string, code: string, parentInventoryId: string | null = null) => ({
  status,
  parentInventoryId,
  product: { id, code },
});

describe('calculateKitStockBreakdown', () => {
  it('calcula falta total quando estoque está zerado', () => {
    const result = calculateKitStockBreakdown(baseRequest, [], []);
    expect(result.remainingKits).toBe(2);
    expect(result.parent.missing).toBe(2);
    expect(result.cameras?.required).toBe(6);
    expect(result.cameras?.missing).toBe(6);
    expect(result.canAssembleAtLeastOne).toBe(false);
    expect(result.hasShortage).toBe(true);
  });

  it('abate estoque em trânsito do cálculo de falta real', () => {
    const ready = [makeUnit('ESTOQUE_GESTOR', 'prod-totem', 'TOT-1')];
    const transit = [
      makeUnit('EM_TRANSITO_GESTOR', 'prod-totem', 'TOT-1'),
      makeUnit('EM_TRANSITO_GESTOR', 'prod-cam', 'CAM-1'),
      makeUnit('EM_TRANSITO_GESTOR', 'prod-cam', 'CAM-1'),
    ];
    const result = calculateKitStockBreakdown(baseRequest, ready, transit);
    expect(result.parent.inStock).toBe(1);
    expect(result.parent.inTransit).toBe(1);
    expect(result.parent.missing).toBe(0);
    expect(result.cameras?.inTransit).toBe(2);
    expect(result.cameras?.missing).toBe(4);
    expect(result.canAssembleAtLeastOne).toBe(false);
    expect(result.hasShortage).toBe(true);
  });

  it('permite montar quando estoque local cobre o kit completo', () => {
    const singleRequest = { ...baseRequest, quantity: 1, kitCamerasCount: 2 };
    const ready = [
      makeUnit('ESTOQUE_GESTOR', 'prod-totem', 'TOT-1'),
      makeUnit('ESTOQUE_GESTOR', 'prod-cam', 'CAM-1'),
      makeUnit('ESTOQUE_GESTOR', 'prod-cam', 'CAM-1'),
    ];
    const result = calculateKitStockBreakdown(singleRequest, ready, []);
    expect(result.canAssembleAtLeastOne).toBe(true);
    expect(result.hasShortage).toBe(false);
  });
});
