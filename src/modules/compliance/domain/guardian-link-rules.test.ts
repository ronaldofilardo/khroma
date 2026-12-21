import { describe, expect, it } from 'vitest';
import { ConflictError } from '@/server/errors';
import {
  assertCanRevokeGuardianLink,
  assertCanVerifyGuardianLink,
  resolveGuardianLinkStage,
} from './guardian-link-rules';

describe('guardian-link-rules', () => {
  it('deriva estágios corretamente', () => {
    expect(resolveGuardianLinkStage({ active: true, verifiedAt: null })).toBe('PENDENTE_VERIFICACAO');
    expect(resolveGuardianLinkStage({ active: true, verifiedAt: new Date() })).toBe('ATIVO_VERIFICADO');
    expect(resolveGuardianLinkStage({ active: false, verifiedAt: new Date() })).toBe('REVOGADO');
  });

  it('bloqueia verificação de vínculo já verificado ou revogado', () => {
    expect(() => assertCanVerifyGuardianLink({ active: false, verifiedAt: null })).toThrow(ConflictError);
    expect(() => assertCanVerifyGuardianLink({ active: true, verifiedAt: new Date() })).toThrow(ConflictError);
  });

  it('bloqueia revogação repetida', () => {
    expect(() => assertCanRevokeGuardianLink({ active: false, verifiedAt: null })).toThrow(ConflictError);
  });
});
