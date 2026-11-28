import { describe, expect, it } from 'vitest';
import {
  checkHardwareServiceCompatibility,
  calculateEquipmentWithAddonsMonthlyTotal,
} from './contract-hardware-services-rules';

describe('checkHardwareServiceCompatibility', () => {
  it('aprova quando todos os servicos solicitados estao no cardapio homologado', () => {
    const result = checkHardwareServiceCompatibility(['srv-img', 'srv-lpr'], ['srv-img']);
    expect(result.isValid).toBe(true);
    expect(result.incompatibleServiceIds).toHaveLength(0);
  });

  it('recusa servicos que nao constam no cardapio homologado do hardware', () => {
    const result = checkHardwareServiceCompatibility(['srv-img'], ['srv-img', 'srv-lpr']);
    expect(result.isValid).toBe(false);
    expect(result.incompatibleServiceIds).toEqual(['srv-lpr']);
  });

  it('aprova lista vazia de servicos adicionais solicitados', () => {
    const result = checkHardwareServiceCompatibility(['srv-img'], []);
    expect(result.isValid).toBe(true);
    expect(result.incompatibleServiceIds).toHaveLength(0);
  });
});

describe('calculateEquipmentWithAddonsMonthlyTotal', () => {
  it('soma o preco base aos adicionais selecionados com precisao de duas casas', () => {
    const total = calculateEquipmentWithAddonsMonthlyTotal(150.0, [60.5, 79.5]);
    expect(total).toBe(290.0);
  });

  it('retorna preco base quando nenhum adicional for selecionado', () => {
    const total = calculateEquipmentWithAddonsMonthlyTotal(150.0, []);
    expect(total).toBe(150.0);
  });
});
