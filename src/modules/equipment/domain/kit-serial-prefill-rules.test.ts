import { describe, expect, it } from 'vitest';
import { resolveKitSerialPrefill } from './kit-serial-prefill-rules';

const kitTarget = {
  product: { id: 'prod-totem', code: 'TOT-1' },
  kitCameraProduct: { id: 'prod-cam', code: 'CAM-1' },
  kitCamerasCount: 2,
};

const makeStock = (serialNumber: string, id: string, code: string) => ({
  serialNumber,
  parentInventoryId: null,
  product: { id, code },
});

describe('resolveKitSerialPrefill', () => {
  it('sinaliza espera de sincronizacao enquanto seriais nao estao em readyStock', () => {
    const result = resolveKitSerialPrefill(kitTarget, [makeStock('TOT-01', 'prod-totem', 'TOT-1')], ['TOT-01', 'CAM-01']);
    expect(result.isWaitingSync).toBe(true);
    expect(result.parentSerial).toBe('');
    expect(result.componentSerials).toEqual([]);
  });

  it('pre-seleciona totem e cameras respeitando kitCamerasCount quando sincronizado', () => {
    const stock = [
      makeStock('TOT-01', 'prod-totem', 'TOT-1'),
      makeStock('CAM-01', 'prod-cam', 'CAM-1'),
      makeStock('CAM-02', 'prod-cam', 'CAM-1'),
      makeStock('CAM-03', 'prod-cam', 'CAM-1'),
    ];
    const result = resolveKitSerialPrefill(kitTarget, stock, ['TOT-01', 'CAM-01', 'CAM-02', 'CAM-03']);
    expect(result.isWaitingSync).toBe(false);
    expect(result.parentSerial).toBe('TOT-01');
    expect(result.componentSerials).toEqual(['CAM-01', 'CAM-02']);
  });
});
