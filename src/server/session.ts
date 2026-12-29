/**
 * Tipos canônicos de sessão e escopo (R-41, R-09, R-24).
 * A sessão é a única fonte de identidade. Nenhum identificador vem do cliente.
 */

export type ActorScope = 'SUPORTE' | 'GESTOR' | 'INTEGRADOR' | 'CONSUMIDOR' | 'PROCESSADOR';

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

/** Deriva o escopo RLS a partir do papel. Coordenador e Funcionário herdam o tenant. */
export function scopeFromRole(role: UserRole): ActorScope {
  if (role === 'SUPORTE' || role === 'ESTOQUISTA') return 'SUPORTE';
  if (role === 'PROCESSADOR') return 'PROCESSADOR';
  if (role === 'GESTOR' || role === 'COORDENADOR') return 'GESTOR';
  if (role === 'INTEGRADOR' || role === 'FUNCIONARIO') return 'INTEGRADOR';
  return 'CONSUMIDOR';
}
