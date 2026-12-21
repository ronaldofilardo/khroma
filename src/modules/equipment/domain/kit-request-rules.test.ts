import { describe, it, expect } from 'vitest';
import { validateKitRequestInput } from './kit-request-rules';

describe('Kit Request Rules', () => {
  it('aprova solicitação padrão que não é kit', () => {
    const result = validateKitRequestInput({ isKit: false });
    expect(result.valid).toBe(true);
  });

  it('rejeita kit sem consumidor final', () => {
    const result = validateKitRequestInput({
      isKit: true,
      kitCamerasCount: 4,
      consumerAccountId: '',
      kitCameraProductId: 'cam-prod-id',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('cliente vinculado');
  });

  it('rejeita kit sem modelo de camera selecionado', () => {
    const result = validateKitRequestInput({
      isKit: true,
      kitCamerasCount: 4,
      consumerAccountId: 'consumer-123',
      kitCameraProductId: '',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('modelo da câmera');
  });

  it('rejeita kit com quantidade de câmeras inválida (< 1 ou > 8)', () => {
    const resLow = validateKitRequestInput({
      isKit: true,
      kitCamerasCount: 0,
      consumerAccountId: 'consumer-123',
      kitCameraProductId: 'cam-prod-id',
    });
    expect(resLow.valid).toBe(false);

    const resHigh = validateKitRequestInput({
      isKit: true,
      kitCamerasCount: 9,
      consumerAccountId: 'consumer-123',
      kitCameraProductId: 'cam-prod-id',
    });
    expect(resHigh.valid).toBe(false);
  });

  it('rejeita kit quando a câmera selecionada é igual ao equipamento principal', () => {
    const result = validateKitRequestInput({
      isKit: true,
      productId: 'same-prod-id',
      kitCamerasCount: 2,
      consumerAccountId: 'consumer-123',
      kitCameraProductId: 'same-prod-id',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('não pode ser igual');
  });

  it('aprova kit com 4 câmeras e consumidor válido', () => {
    const result = validateKitRequestInput({
      isKit: true,
      productId: 'parent-prod-id',
      kitCamerasCount: 4,
      consumerAccountId: 'consumer-123',
      kitCameraProductId: 'cam-prod-id',
    });
    expect(result.valid).toBe(true);
  });
});
