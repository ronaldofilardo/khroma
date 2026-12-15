import { describe, it, expect } from 'vitest';
import { assertAuthorized } from './authorize';
import type { Session } from './session';

function buildMockSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-01',
    userId: 'user-01',
    organizationId: 'org-01',
    role,
    scope: 'GESTOR',
    email: 'user@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('Authorize RBAC Matrix', () => {
  it('permite GESTOR consultar contas e cobrancas de sua carteira', () => {
    const session = buildMockSession('GESTOR');
    expect(() => assertAuthorized(session, 'conta:read')).not.toThrow();
    expect(() => assertAuthorized(session, 'billing:read')).not.toThrow();
  });

  it('bloqueia GESTOR de gerenciar faturamento global', () => {
    const session = buildMockSession('GESTOR');
    expect(() => assertAuthorized(session, 'billing:manage')).toThrow('Ação não autorizada');
  });

  it('permite SUPORTE acessar operacoes globais', () => {
    const session = buildMockSession('SUPORTE');
    expect(() => assertAuthorized(session, 'billing:activation:confirm')).not.toThrow();
    expect(() => assertAuthorized(session, 'config:product:manage')).not.toThrow();
  });

  it('permite ESTOQUISTA realizar stock-entry e ler organizacao/sessao', () => {
    const session = buildMockSession('ESTOQUISTA');
    expect(() => assertAuthorized(session, 'equipment:stock-entry')).not.toThrow();
    expect(() => assertAuthorized(session, 'organization:read')).not.toThrow();
    expect(() => assertAuthorized(session, 'session:read-own')).not.toThrow();
  });

  it('bloqueia ESTOQUISTA de acessar modulos administrativos, faturamento e leads', () => {
    const session = buildMockSession('ESTOQUISTA');
    expect(() => assertAuthorized(session, 'billing:read')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'lead:read')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'distribution:manage')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'user:create')).toThrow('Ação não autorizada');
  });
});
