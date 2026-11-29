export interface DddRouteCandidate {
  readonly ddd: string;
  readonly responsibleOrgId: string;
  readonly active: boolean;
}

type RoutingDecision =
  | { readonly status: 'ASSIGNED'; readonly assignedOrgId: string }
  | { readonly status: 'UNROUTED'; readonly assignedOrgId: null };

/** Resolve a rota ativa correspondente ao DDD; sem rota, o lead fica sem atribuição. */
export function resolveLeadRouting(
  ddd: string | null,
  activeRoutes: readonly DddRouteCandidate[],
): RoutingDecision {
  if (ddd === null) {
    return { status: 'UNROUTED', assignedOrgId: null };
  }
  const matchedRoute = activeRoutes.find((route) => route.ddd === ddd && route.active);
  if (!matchedRoute) {
    return { status: 'UNROUTED', assignedOrgId: null };
  }
  return { status: 'ASSIGNED', assignedOrgId: matchedRoute.responsibleOrgId };
}

/** Valida vínculo gestor-integrador e posse antes de delegar um lead. */
export function canDelegateLeadToIntegrator(
  leadAssignedOrgId: string | null,
  gestorOrgId: string,
  targetIntegratorManagerId: string | null,
  isCurrentAssigneeSubordinate = false,
): boolean {
  if (targetIntegratorManagerId !== gestorOrgId) {
    return false;
  }
  const isDirectlyWithGestor = leadAssignedOrgId === gestorOrgId;
  return isDirectlyWithGestor || isCurrentAssigneeSubordinate;
}
