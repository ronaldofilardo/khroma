import { describe, expect, it } from 'vitest';
import { assertAuthorized } from './authorize';
import { scopeFromRole, type Session } from './session';

function buildSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-loc-01',
    userId: 'user-loc-01',
    organizationId: 'org-loc-01',
    role,
    scope: scopeFromRole(role),
    email: 'loc@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('location RBAC matrix', () => {
  it('permite SUPORTE ler, criar e gerenciar locais sem check-in de campo', () => {
    const session = buildSession('SUPORTE');
    expect(() => assertAuthorized(session, 'location:read')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:create')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:manage')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:checkin')).toThrow('Ação não autorizada');
  });

  it('permite GESTOR somente leitura de local', () => {
    const session = buildSession('GESTOR');
    expect(() => assertAuthorized(session, 'location:read')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:checkin')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'location:create')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'location:manage')).toThrow('Ação não autorizada');
  });

  it('permite INTEGRADOR todas as permissões de localização', () => {
    const session = buildSession('INTEGRADOR');
    expect(() => assertAuthorized(session, 'location:read')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:checkin')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:create')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:manage')).not.toThrow();
  });

  it('permite FUNCIONARIO ler, fazer check-in e criar sem gerenciar/arquivar', () => {
    const session = buildSession('FUNCIONARIO');
    expect(() => assertAuthorized(session, 'location:read')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:checkin')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:create')).not.toThrow();
    expect(() => assertAuthorized(session, 'location:manage')).toThrow('Ação não autorizada');
  });

  it.each(['ESTOQUISTA', 'COORDENADOR'] as const)('nega todas as permissões location:* para %s', (role) => {
    const session = buildSession(role);
    expect(() => assertAuthorized(session, 'location:read')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'location:checkin')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'location:create')).toThrow('Ação não autorizada');
    expect(() => assertAuthorized(session, 'location:manage')).toThrow('Ação não autorizada');
  });
});
