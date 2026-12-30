import { describe, expect, it } from 'vitest';
import { getSupportCreatableRoles } from './support-user-role-rules';

describe('getSupportCreatableRoles', () => {
  it('limits operator organizations to support and stock profiles', () => {
    expect(getSupportCreatableRoles({
      kind: 'OPERADORA',
      managerId: null,
      activeUserRoles: ['SUPORTE'],
      managerHasActiveGestor: false,
    })).toEqual(['SUPORTE', 'ESTOQUISTA']);
  });

  it('offers coordinator only on a manager organization', () => {
    expect(getSupportCreatableRoles({
      kind: 'PARCEIRA',
      managerId: null,
      activeUserRoles: ['GESTOR'],
      managerHasActiveGestor: false,
    })).toEqual(['COORDENADOR']);
  });

  it('offers employee only on an integrator organization', () => {
    expect(getSupportCreatableRoles({
      kind: 'PARCEIRA',
      managerId: 'manager-1',
      activeUserRoles: ['INTEGRADOR'],
      managerHasActiveGestor: true,
    })).toEqual(['FUNCIONARIO']);
  });

  it('does not create integrator users when their manager is inactive', () => {
    expect(getSupportCreatableRoles({
      kind: 'PARCEIRA',
      managerId: 'manager-1',
      activeUserRoles: [],
      managerHasActiveGestor: false,
    })).toEqual(['PROCESSADOR']);
  });
});
