const ACADEMY_MANUAL_BY_ROLE: Readonly<Record<string, string>> = {
  SUPORTE: '/academy/suporte',
  GESTOR: '/academy/gestor',
  COORDENADOR: '/academy/coordenador',
  INTEGRADOR: '/academy/integrador',
  FUNCIONARIO: '/academy/funcionario',
  ESTOQUISTA: '/academy/estoquista',
  PROCESSADOR: '/academy',
};

function isSafePanelPath(candidate: string): boolean {
  return candidate.startsWith('/painel') && !candidate.startsWith('//');
}

/** Chave de localStorage para suprimir o aviso do Academy por usuário. */
export function getAcademyWelcomeStorageKey(userId: string): string {
  return `khroma:academy-welcome:dismissed:${userId}`;
}

/** Resolve o link do manual do Academy para o papel, preservando `?from=` seguro. */
export function getAcademyHrefForRole(role: string, fromPath?: string): string {
  const baseHref = ACADEMY_MANUAL_BY_ROLE[role] ?? '/academy';
  if (fromPath !== undefined && isSafePanelPath(fromPath)) {
    return `${baseHref}?from=${encodeURIComponent(fromPath)}`;
  }
  return baseHref;
}
