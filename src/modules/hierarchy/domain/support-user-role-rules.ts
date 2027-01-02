type SupportUserRole =
  | 'SUPORTE'
  | 'ESTOQUISTA'
  | 'PROCESSADOR'
  | 'GESTOR'
  | 'COORDENADOR'
  | 'INTEGRADOR'
  | 'FUNCIONARIO';

type SupportUserOrganizationContext = {
  readonly kind: 'OPERADORA' | 'PARCEIRA' | 'CONSUMIDORA';
  readonly managerId: string | null;
  readonly activeUserRoles: readonly SupportUserRole[];
  readonly managerHasActiveGestor: boolean;
};

function canCreateProcessor(roles: readonly SupportUserRole[]): boolean {
  return roles.every((role) => role === 'PROCESSADOR');
}

function canCreateManager(organization: SupportUserOrganizationContext): boolean {
  return organization.managerId === null
    && !organization.activeUserRoles.includes('GESTOR')
    && !organization.activeUserRoles.includes('INTEGRADOR')
    && !organization.activeUserRoles.includes('PROCESSADOR');
}

function canCreateCoordinator(organization: SupportUserOrganizationContext): boolean {
  return organization.managerId === null
    && organization.activeUserRoles.includes('GESTOR')
    && !organization.activeUserRoles.includes('INTEGRADOR');
}

function canCreateIntegrator(organization: SupportUserOrganizationContext): boolean {
  const hasValidManager = organization.managerId === null || organization.managerHasActiveGestor;
  return hasValidManager
    && !organization.activeUserRoles.includes('GESTOR')
    && !organization.activeUserRoles.includes('INTEGRADOR')
    && !organization.activeUserRoles.includes('PROCESSADOR');
}

function canCreateEmployee(organization: SupportUserOrganizationContext): boolean {
  return organization.activeUserRoles.includes('INTEGRADOR')
    && !organization.activeUserRoles.includes('GESTOR')
    && !organization.activeUserRoles.includes('PROCESSADOR');
}

export function getSupportCreatableRoles(
  organization: SupportUserOrganizationContext,
): readonly SupportUserRole[] {
  if (organization.kind === 'OPERADORA') return ['SUPORTE', 'ESTOQUISTA'];
  if (organization.kind !== 'PARCEIRA') return [];

  const roles: SupportUserRole[] = [];
  if (canCreateProcessor(organization.activeUserRoles)) roles.push('PROCESSADOR');
  if (canCreateManager(organization)) roles.push('GESTOR');
  if (canCreateCoordinator(organization)) roles.push('COORDENADOR');
  if (canCreateIntegrator(organization)) roles.push('INTEGRADOR');
  if (canCreateEmployee(organization)) roles.push('FUNCIONARIO');
  return roles;
}
