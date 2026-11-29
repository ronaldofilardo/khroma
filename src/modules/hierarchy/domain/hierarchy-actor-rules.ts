import type { UserRole } from '@/server/session';

type HierarchyActorType = 'GESTOR' | 'COORDENADOR' | 'INTEGRADOR' | 'FUNCIONARIO';

export function canCreateActor(
  creatorRole: UserRole,
  targetType: HierarchyActorType,
): boolean {
  if (creatorRole === 'SUPORTE') return true;
  if (creatorRole === 'GESTOR') {
    return targetType === 'COORDENADOR' || targetType === 'INTEGRADOR';
  }
  if (creatorRole === 'INTEGRADOR') return targetType === 'FUNCIONARIO';
  return false;
}

export function canTransferPortfolio(actorRole: UserRole): boolean {
  return actorRole === 'SUPORTE';
}
