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

/** Seções do menu conforme o papel e as permissões reais do usuário. */
export function getNavSections(role: string, isDistributor?: boolean): readonly NavSection[] {
  if (role === 'SUPORTE') return getSupportNavSections();
  if (role === 'ESTOQUISTA') return getEstoquistaNavSections();
  if (role === 'GESTOR') return getGestorNavSections(isDistributor);
  if (role === 'COORDENADOR') return getCoordenadorNavSections();
  if (role === 'INTEGRADOR') return getIntegratorNavSections();
  return getFuncionarioNavSections();
}
