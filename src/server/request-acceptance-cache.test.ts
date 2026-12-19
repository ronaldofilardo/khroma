import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const sharedStore = vi.hoisted(() => new Set<string>());

vi.mock('react', () => ({
  cache: () => () => sharedStore,
}));

import {
  hasVerifiedAcceptancesInRequest,
  markAcceptancesVerifiedInRequest,
} from './request-acceptance-cache';

function buildSession(sessionId: string, userId: string): Session {
  return {
    sessionId,
    userId,
    organizationId: 'org-1',
    role: 'INTEGRADOR',
    scope: 'INTEGRADOR',
    email: 'integrador@khroma.test',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  };
}

describe('request-acceptance-cache', () => {
  it('retorna false antes de marcar e true após marcar a mesma sessão', () => {
    sharedStore.clear();
    const session = buildSession('sess-1', 'user-1');

    expect(hasVerifiedAcceptancesInRequest(session)).toBe(false);
    markAcceptancesVerifiedInRequest(session);
    expect(hasVerifiedAcceptancesInRequest(session)).toBe(true);
  });

  it('isola chaves por par sessionId:userId', () => {
    sharedStore.clear();
    const first = buildSession('sess-1', 'user-1');
    const second = buildSession('sess-2', 'user-1');
    const third = buildSession('sess-1', 'user-2');

    markAcceptancesVerifiedInRequest(first);

    expect(hasVerifiedAcceptancesInRequest(second)).toBe(false);
    expect(hasVerifiedAcceptancesInRequest(third)).toBe(false);
  });
});
