import { describe, expect, it } from 'vitest';
import { ConflictError } from '@/server/errors';
import {
  assertCanTransitionLegalVersion,
  canTransitionLegalVersion,
} from './legal-version-transition-rules';

describe('legal-version-transition-rules', () => {
  it.each([
    ['RASCUNHO', 'PENDENTE_VALIDACAO_JURIDICA', true],
    ['PENDENTE_VALIDACAO_JURIDICA', 'VIGENTE', true],
    ['PENDENTE_VALIDACAO_JURIDICA', 'RASCUNHO', true],
    ['VIGENTE', 'SUBSTITUIDA', true],
    ['RASCUNHO', 'VIGENTE', false],
    ['VIGENTE', 'RASCUNHO', false],
    ['SUBSTITUIDA', 'VIGENTE', false],
  ] as const)('valida transição %s -> %s como %s', (from, to, expected) => {
    expect(canTransitionLegalVersion(from, to)).toBe(expected);
  });

  it('lança ConflictError para transição proibida', () => {
    expect(() => assertCanTransitionLegalVersion('SUBSTITUIDA', 'VIGENTE')).toThrow(ConflictError);
    expect(() => assertCanTransitionLegalVersion('RASCUNHO', 'VIGENTE')).toThrow(ConflictError);
  });
});
