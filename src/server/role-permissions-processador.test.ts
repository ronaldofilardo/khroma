import { describe, expect, it } from 'vitest';
import { hasRolePermission } from '@/server/role-permissions';
import { scopeFromRole } from '@/server/session';
import {
  getRequiredDocumentTypesForUser,
  requiresAcceptance,
} from '@/modules/compliance/domain/acceptance-policy-rules';
import type { Permission } from '@/server/permissions';

describe('RBAC e escopo do perfil PROCESSADOR', () => {
  it('mapeia PROCESSADOR para escopo RLS dedicado PROCESSADOR', () => {
    expect(scopeFromRole('PROCESSADOR')).toBe('PROCESSADOR');
  });

  it('dispensa aceite individual no primeiro login como ESTOQUISTA', () => {
    expect(requiresAcceptance('PROCESSADOR')).toBe(false);
    expect(getRequiredDocumentTypesForUser('PROCESSADOR', false)).toEqual([]);
  });

  it.each<Permission>([
    'organization:read',
    'session:read-own',
    'session:revoke',
    'processor:signal:read',
    'processor:signal:toggle',
  ])('concede permissão operacional mínima %s ao PROCESSADOR', (permission) => {
    expect(hasRolePermission('PROCESSADOR', permission)).toBe(true);
  });

  it.each<Permission>([
    'billing:read',
    'billing:manage',
    'conta:read',
    'conta:manage',
    'margin:read',
    'lead:read',
    'audit:read',
    'outbox:read',
    'equipment:signal:simulate',
    'processor:user:manage',
    'config:read',
  ])('nega acesso sensível %s ao PROCESSADOR', (permission) => {
    expect(hasRolePermission('PROCESSADOR', permission)).toBe(false);
  });

  it('concede processor:user:manage exclusivamente ao SUPORTE', () => {
    expect(hasRolePermission('SUPORTE', 'processor:user:manage')).toBe(true);
    expect(hasRolePermission('GESTOR', 'processor:user:manage')).toBe(false);
    expect(hasRolePermission('INTEGRADOR', 'processor:user:manage')).toBe(false);
  });
});
