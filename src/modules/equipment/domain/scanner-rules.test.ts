import { describe, it, expect } from 'vitest';
import {
  sanitizeScannedSerial,
  validateScannedSerial,
  validateBatchScanAvailability,
} from './scanner-rules';

describe('Scanner Domain Rules', () => {
  it('sanitiza serial a partir de payload JSON', () => {
    const jsonPayload = '{"sn":"XT01-2026-009"}';
    expect(sanitizeScannedSerial(jsonPayload)).toBe('XT01-2026-009');
  });

  it('sanitiza serial em texto puro com espacos', () => {
    expect(sanitizeScannedSerial('   XT01-8899   ')).toBe('XT01-8899');
  });

  it('rejeita serial com menos de 3 caracteres', () => {
    const result = validateScannedSerial('XT');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('muito curto');
  });

  it('aprova serial valido', () => {
    const result = validateScannedSerial('XT01-2026-001');
    expect(result.valid).toBe(true);
    expect(result.serial).toBe('XT01-2026-001');
  });

  it('impede escaneamento se lote estiver concluido', () => {
    const check = validateBatchScanAvailability({
      status: 'CONCLUIDO',
      expectedQuantity: 12,
      registeredCount: 12,
    });
    expect(check.canScan).toBe(false);
    expect(check.error).toContain('concluído');
  });

  it('impede escaneamento se lote atingiu meta esperada', () => {
    const check = validateBatchScanAvailability({
      status: 'EM_RECEBIMENTO',
      expectedQuantity: 5,
      registeredCount: 5,
    });
    expect(check.canScan).toBe(false);
    expect(check.error).toContain('atingiu a meta');
  });
});
