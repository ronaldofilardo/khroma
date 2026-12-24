import { describe, it, expect } from 'vitest';
import { assertAuthorized } from './authorize';
import type { Session, UserRole } from './session';

function buildSession(role: UserRole): Session {
  return {
    sessionId: 'sess-01',
    userId: 'user-01',
    organizationId: 'org-01',
    role,
    scope: role === 'ESTOQUISTA' ? 'SUPORTE' : (role === 'COORDENADOR' ? 'GESTOR' : (role === 'FUNCIONARIO' ? 'INTEGRADOR' : role)),
    email: 'user@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('Equipment RBAC Matrix', () => {
  it.each(['ESTOQUISTA', 'COORDENADOR', 'FUNCIONARIO'] as const)(
    'bloqueia %s das permissoes de movimentacao, leitura global e simulador',
    (role) => {
      const session = buildSession(role);
      expect(() => assertAuthorized(session, 'equipment:stock-read')).toThrow('Ação não autorizada');
      expect(() => assertAuthorized(session, 'equipment:request')).toThrow('Ação não autorizada');
      expect(() => assertAuthorized(session, 'equipment:request:manage')).toThrow('Ação não autorizada');
      expect(() => assertAuthorized(session, 'equipment:dispatch')).toThrow('Ação não autorizada');
      expect(() => assertAuthorized(session, 'equipment:receive')).toThrow('Ação não autorizada');
      expect(() => assertAuthorized(session, 'equipment:return')).toThrow('Ação não autorizada');
      expect(() => assertAuthorized(session, 'equipment:signal:simulate')).toThrow('Ação não autorizada');
    },
  );

  it('permite ao SUPORTE todas as permissoes de equipamento e simulador', () => {
    const session = buildSession('SUPORTE');
    expect(() => assertAuthorized(session, 'equipment:stock-read')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:request')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:request:manage')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:dispatch')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:receive')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:return')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:signal:simulate')).not.toThrow();
  });

  it('permite ao GESTOR operacoes de distribuicao e bloqueia estoque central', () => {
    const session = buildSession('GESTOR');
    expect(() => assertAuthorized(session, 'equipment:request')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:request:manage')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:dispatch')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:receive')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:return')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:signal:simulate')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'equipment:stock-read')).toThrow('Ação não autorizada');
  });

  it('permite ao INTEGRADOR apenas solicitar e receber equipamentos', () => {
    const session = buildSession('INTEGRADOR');
    expect(() => assertAuthorized(session, 'equipment:request')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:receive')).not.toThrow();
    expect(() => assertAuthorized(session, 'equipment:dispatch')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'equipment:return')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'equipment:request:manage')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'equipment:stock-read')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'equipment:signal:simulate')).toThrow('Ação não autorizada');
  });
});
