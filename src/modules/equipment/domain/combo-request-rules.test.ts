import { describe, it, expect } from 'vitest';
import { validateComboRequestInput } from './combo-request-rules';

describe('Combo Request Rules', () => {
  it('aprova solicitação padrão que não é combo', () => {
    const result = validateComboRequestInput({ isCombo: false });
    expect(result.valid).toBe(true);
  });

  it('rejeita combo sem consumidor final', () => {
    const result = validateComboRequestInput({
      isCombo: true,
      comboCamerasCount: 4,
      consumerAccountId: '',
      comboCameraProductId: 'cam-prod-id',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('cliente vinculado');
  });

  it('rejeita combo sem modelo de camera selecionado', () => {
    const result = validateComboRequestInput({
      isCombo: true,
      comboCamerasCount: 4,
      consumerAccountId: 'consumer-123',
      comboCameraProductId: '',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('modelo da câmera');
  });

  it('rejeita combo com quantidade de câmeras inválida (< 1 ou > 8)', () => {
    const resLow = validateComboRequestInput({
      isCombo: true,
      comboCamerasCount: 0,
      consumerAccountId: 'consumer-123',
      comboCameraProductId: 'cam-prod-id',
    });
    expect(resLow.valid).toBe(false);

    const resHigh = validateComboRequestInput({
      isCombo: true,
      comboCamerasCount: 9,
      consumerAccountId: 'consumer-123',
      comboCameraProductId: 'cam-prod-id',
    });
    expect(resHigh.valid).toBe(false);
  });

  it('aprova combo com 4 câmeras e consumidor válido', () => {
    const result = validateComboRequestInput({
      isCombo: true,
      comboCamerasCount: 4,
      consumerAccountId: 'consumer-123',
      comboCameraProductId: 'cam-prod-id',
    });
    expect(result.valid).toBe(true);
  });
});
