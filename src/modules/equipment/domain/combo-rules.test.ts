import { describe, it, expect } from 'vitest';
import {
  validateComboAssembly,
  validateComboReceiptVerification,
} from './combo-rules';

describe('Combo Domain Rules', () => {
  it('rejeita montagem com totem em status diferente de ESTOQUE_GESTOR', () => {
    const result = validateComboAssembly({
      parentSerial: 'TOT-001',
      componentSerials: ['CAM-01', 'CAM-02'],
      parentStatus: 'EM_ESTOQUE',
      parentDistributorId: 'dist-01',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('estoque do distribuidor');
  });

  it('rejeita montagem com serial de componente duplicado', () => {
    const result = validateComboAssembly({
      parentSerial: 'TOT-001',
      componentSerials: ['CAM-01', 'CAM-01'],
      parentStatus: 'ESTOQUE_GESTOR',
      parentDistributorId: 'dist-01',
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Serial duplicado');
  });

  it('aprova montagem de totem com 4 cameras distintas', () => {
    const result = validateComboAssembly({
      parentSerial: 'TOT-001',
      componentSerials: ['CAM-01', 'CAM-02', 'CAM-03', 'CAM-04'],
      parentStatus: 'ESTOQUE_GESTOR',
      parentDistributorId: 'dist-01',
    });
    expect(result.valid).toBe(true);
  });

  it('valida conferencia com sucesso quando todos os seriais batem', () => {
    const expected = ['CAM-01', 'CAM-02', 'CAM-03', 'CAM-04'];
    const scanned = ['CAM-04', 'CAM-02', 'CAM-01', 'CAM-03'];
    const result = validateComboReceiptVerification(expected, scanned);
    expect(result.verified).toBe(true);
    expect(result.missingSerials.length).toBe(0);
    expect(result.unexpectedSerials.length).toBe(0);
  });

  it('detecta divergencia quando falta camera ou serial nao confere', () => {
    const expected = ['CAM-01', 'CAM-02'];
    const scanned = ['CAM-01', 'CAM-99'];
    const result = validateComboReceiptVerification(expected, scanned);
    expect(result.verified).toBe(false);
    expect(result.missingSerials).toContain('CAM-02');
    expect(result.unexpectedSerials).toContain('CAM-99');
  });
});
