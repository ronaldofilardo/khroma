import { cache } from 'react';
import type { Session } from '@/server/session';

/**
 * Deduplicação de verificação de aceites dentro de uma mesma requisição RSC.
 * Em Server Actions, Route Handlers ou testes fora de árvore RSC, `React.cache`
 * cria um novo Set por chamada — a verificação de segurança nunca é pulada.
 * Apenas aprovações confirmadas são registradas; falhas nunca entram em cache.
 */
const getVerifiedAcceptanceKeys = cache(() => new Set<string>());

function buildAcceptanceCacheKey(session: Session): string {
  return `${session.sessionId}:${session.userId}`;
}

export function hasVerifiedAcceptancesInRequest(session: Session): boolean {
  const verifiedKeys = getVerifiedAcceptanceKeys();
  return verifiedKeys.has(buildAcceptanceCacheKey(session));
}

export function markAcceptancesVerifiedInRequest(session: Session): void {
  const verifiedKeys = getVerifiedAcceptanceKeys();
  verifiedKeys.add(buildAcceptanceCacheKey(session));
}
