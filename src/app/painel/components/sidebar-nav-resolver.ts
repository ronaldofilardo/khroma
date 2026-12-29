import {
  getEstoquistaNavSections,
  getGestorNavSections,
  getIntegratorNavSections,
  type NavSection,
} from '@/app/painel/components/sidebar-nav-sections';
import {
  getCoordenadorNavSections,
  getFuncionarioNavSections,
} from '@/app/painel/components/sidebar-role-nav-sections';
import { getSupportNavSections } from '@/app/painel/components/sidebar-support-nav-sections';
import { getAcademyHrefForRole } from '@/app/painel/components/academy-links';

function resolveRoleSections(role: string, isDistributor?: boolean): readonly NavSection[] {
  if (role === 'SUPORTE') return getSupportNavSections();
  if (role === 'ESTOQUISTA') return getEstoquistaNavSections();
  if (role === 'PROCESSADOR') {
    return [{ sectionTitle: 'Processador', items: [{ label: 'Simulador de Sinal', href: '/painel/processador' }] }];
  }
  if (role === 'GESTOR') return getGestorNavSections(isDistributor);
  if (role === 'COORDENADOR') return getCoordenadorNavSections();
  if (role === 'INTEGRADOR') return getIntegratorNavSections();
  return getFuncionarioNavSections();
}

/** Seções do menu conforme o papel e as permissões reais do usuário. */
export function getNavSections(role: string, isDistributor?: boolean): readonly NavSection[] {
  const roleSections = resolveRoleSections(role, isDistributor);
  const helpSection: NavSection = {
    sectionTitle: 'Ajuda',
    items: [{ label: 'Central de Ajuda (Academy)', href: getAcademyHrefForRole(role) }],
  };
  return [...roleSections, helpSection];
}
