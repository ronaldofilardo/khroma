import { describe, expect, it } from 'vitest';
import {
  evaluateLocationActivation,
  hasEffectiveAnchoredLocation,
} from './activation-location-rules';

describe('activation-location-rules', () => {
  it('considera âncora própria, do pai ou do kit', () => {
    expect(hasEffectiveAnchoredLocation({ hasAnchoredLocation: true })).toBe(true);
    expect(hasEffectiveAnchoredLocation({ hasAnchoredLocation: false, parentHasAnchoredLocation: true })).toBe(true);
    expect(hasEffectiveAnchoredLocation({ hasAnchoredLocation: false, kitHasAnchoredLocation: true })).toBe(true);
    expect(hasEffectiveAnchoredLocation({ hasAnchoredLocation: false })).toBe(false);
  });

  it('libera ativação sem bypass quando há âncora efetiva', () => {
    const result = evaluateLocationActivation({ hasAnchoredLocation: true });
    expect(result).toEqual({ allowed: true, viaBypass: false });
  });

  it('libera ativação via bypass quando motivo válido é informado', () => {
    const result = evaluateLocationActivation(
      { hasAnchoredLocation: false },
      'Área sem sinal confirmada pelo SUPORTE',
    );
    expect(result).toEqual({ allowed: true, viaBypass: true });
  });

  it('bloqueia ativação sem âncora e sem motivo válido de bypass', () => {
    expect(evaluateLocationActivation({ hasAnchoredLocation: false })).toEqual({
      allowed: false,
      viaBypass: false,
    });
    expect(evaluateLocationActivation({ hasAnchoredLocation: false }, 'ok')).toEqual({
      allowed: false,
      viaBypass: false,
    });
  });
});
