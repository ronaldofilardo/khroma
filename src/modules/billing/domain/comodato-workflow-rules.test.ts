import { describe, expect, it } from 'vitest';
import { resolveComodatoHeaderStatus } from './comodato-workflow-rules';

describe('comodato-workflow-rules', () => {
  it('retorna PAGA somente quando todas as parcelas estão quitadas', () => {
    expect(resolveComodatoHeaderStatus(['PAGA', 'PAGA'])).toBe('PAGA');
    expect(resolveComodatoHeaderStatus(['PAGA', 'EMITIDA'])).toBe('EMITIDA');
  });

  it('retorna ESTORNADA quando há parcela estornada e nenhuma quitada', () => {
    expect(resolveComodatoHeaderStatus(['ESTORNADA', 'EMITIDA'])).toBe('ESTORNADA');
  });

  it('retorna CANCELADA quando todas as parcelas foram canceladas', () => {
    expect(resolveComodatoHeaderStatus(['CANCELADA', 'CANCELADA'])).toBe('CANCELADA');
  });

  it('retorna PAGA em mistura de parcelas PAGA e CANCELADA', () => {
    expect(resolveComodatoHeaderStatus(['PAGA', 'PAGA', 'CANCELADA'])).toBe('PAGA');
  });
});
