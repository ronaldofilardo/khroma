/**
 * Tipos canônicos de sessão e escopo (R-41, R-09, R-24).
 * A sessão é a única fonte de identidade. Nenhum identificador vem do cliente.
 */

export type ActorScope =
  | 'SUPORTE'
  | 'ESTOQUISTA'
  | 'GESTOR'
  | 'COORDENADOR'
  | 'INTEGRADOR'
  | 'FUNCIONARIO'
  | 'CONSUMIDOR'
  | 'PROCESSADOR';

export const USER_ROLES = [
  'SUPORTE',
  'ESTOQUISTA',
  'PROCESSADOR',
  'GESTOR',
  'COORDENADOR',
  'INTEGRADOR',
  'FUNCIONARIO',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type Session = {
  readonly sessionId: string;
  readonly userId: string;
  readonly organizationId: string;
  readonly role: UserRole;
  readonly scope: ActorScope;
  readonly email: string;
  readonly expiresAt: Date;
};

/** Deriva o escopo RLS a partir do papel. Cada papel tem seu próprio escopo de menor privilégio. */
export function scopeFromRole(role: UserRole): ActorScope {
  if (role === 'SUPORTE') return 'SUPORTE';
  if (role === 'ESTOQUISTA') return 'ESTOQUISTA';
  if (role === 'PROCESSADOR') return 'PROCESSADOR';
  if (role === 'GESTOR') return 'GESTOR';
  if (role === 'COORDENADOR') return 'COORDENADOR';
  if (role === 'INTEGRADOR') return 'INTEGRADOR';
  if (role === 'FUNCIONARIO') return 'FUNCIONARIO';
  return 'CONSUMIDOR';
}
