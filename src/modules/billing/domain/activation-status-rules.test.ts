import { describe, expect, it } from 'vitest';
import {
  canTransitionActivationStatus,
  assertCanActivate,
  assertServiceIsActive,
  isActivationPending,
} from './activation-status-rules';

describe('activation-status-rules', () => {
  it('permite transição de AGUARDANDO_PAGAMENTO para ATIVO', () => {
    expect(canTransitionActivationStatus('AGUARDANDO_PAGAMENTO', 'ATIVO')).toBe(true);
  });

  it('permite transição de AGUARDANDO_PAGAMENTO para DESATIVADO', () => {
    expect(canTransitionActivationStatus('AGUARDANDO_PAGAMENTO', 'DESATIVADO')).toBe(true);
  });

  it('proíbe transição direta de AGUARDANDO_PAGAMENTO para BLOQUEADO', () => {
    expect(canTransitionActivationStatus('AGUARDANDO_PAGAMENTO', 'BLOQUEADO')).toBe(false);
  });

  it('permite ciclo ATIVO para BLOQUEADO e retorno para ATIVO', () => {
    expect(canTransitionActivationStatus('ATIVO', 'BLOQUEADO')).toBe(true);
    expect(canTransitionActivationStatus('BLOQUEADO', 'ATIVO')).toBe(true);
  });

  it('permite religar a licença: volta para AGUARDANDO_PAGAMENTO', () => {
    expect(canTransitionActivationStatus('ATIVO', 'AGUARDANDO_PAGAMENTO')).toBe(true);
    expect(canTransitionActivationStatus('DESATIVADO', 'AGUARDANDO_PAGAMENTO')).toBe(true);
  });

  it('proíbe religar direto para ATIVO sem nova confirmação de pagamento', () => {
    expect(canTransitionActivationStatus('DESATIVADO', 'ATIVO')).toBe(false);
  });

  it('assertCanActivate não lança erro quando AGUARDANDO_PAGAMENTO', () => {
    expect(() => assertCanActivate('AGUARDANDO_PAGAMENTO')).not.toThrow();
  });

  it('assertCanActivate lança ConflictError quando já ATIVO', () => {
    expect(() => assertCanActivate('ATIVO')).toThrowError(/Não é possível ativar/);
  });

  it('assertServiceIsActive lança ConflictError quando AGUARDANDO_PAGAMENTO', () => {
    expect(() => assertServiceIsActive('AGUARDANDO_PAGAMENTO')).toThrowError(
      'Ativação pendente: 1ª cobrança não confirmada.',
    );
  });

  it('isActivationPending identifica corretamente AGUARDANDO_PAGAMENTO', () => {
    expect(isActivationPending('AGUARDANDO_PAGAMENTO')).toBe(true);
    expect(isActivationPending('ATIVO')).toBe(false);
  });
});
