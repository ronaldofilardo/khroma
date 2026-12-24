import { describe, expect, it } from 'vitest';
import type { Session } from '@/server/session';
import { assertNoManagerCycle, assertValidIntegratorTarget } from './integrator-target-guard';

const GESTOR_ID = '11111111-1111-4111-8111-111111111111';
const INT_ID = '22222222-2222-4222-8222-222222222222';

const GESTOR_SESSION: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: GESTOR_ID,
  role: 'GESTOR', scope: 'GESTOR', email: 'g@khroma.com', expiresAt: new Date(),
};

describe('integrator-target-guard', () => {
  it('bloqueia GESTOR editando a própria organização', () => {
    expect(() =>
      assertValidIntegratorTarget(GESTOR_SESSION, {
        id: GESTOR_ID, kind: 'PARCEIRA', deletedAt: null, managerId: null,
        users: [{ role: 'INTEGRADOR' }],
      }),
    ).toThrow('Gestor não pode editar a própria organização como integrador.');
  });

  it('rejeita organização com usuário GESTOR ou sem INTEGRADOR', () => {
    expect(() =>
      assertValidIntegratorTarget(GESTOR_SESSION, {
        id: INT_ID, kind: 'PARCEIRA', deletedAt: null, managerId: GESTOR_ID,
        users: [{ role: 'GESTOR' }],
      }),
    ).toThrow('Organização alvo não é um integrador válido.');
  });

  it('rejeita ciclo managerId === orgId', () => {
    expect(() => assertNoManagerCycle(INT_ID, INT_ID)).toThrow(
      'Uma organização não pode ser gestora de si mesma.',
    );
  });

  it('permite integrador ativo vinculado a outro gestor', () => {
    expect(() =>
      assertValidIntegratorTarget(GESTOR_SESSION, {
        id: INT_ID, kind: 'PARCEIRA', deletedAt: null, managerId: GESTOR_ID,
        users: [{ role: 'INTEGRADOR' }],
      }),
    ).not.toThrow();
    expect(() => assertNoManagerCycle(INT_ID, GESTOR_ID)).not.toThrow();
  });
});
