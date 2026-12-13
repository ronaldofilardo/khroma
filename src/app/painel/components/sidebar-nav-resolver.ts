import {
  getEstoquistaNavSections,
  getGestorNavSections,
  getIntegratorNavSections,
  type NavSection,
} from '@/app/painel/components/sidebar-nav-sections';
import { getSupportNavSections } from '@/app/painel/components/sidebar-support-nav-sections';

/** Seções do menu conforme o papel do usuário. */
export function getNavSections(role: string, isDistributor?: boolean): readonly NavSection[] {
  if (role === 'SUPORTE') return getSupportNavSections();
  if (role === 'ESTOQUISTA') return getEstoquistaNavSections();
  if (role === 'GESTOR') return getGestorNavSections(isDistributor);
  if (role === 'COORDENADOR') return getGestorNavSections(false);
  if (role === 'INTEGRADOR') return getIntegratorNavSections();
  return getIntegratorNavSections().map((section) => ({
    ...section,
    items: section.items.filter(
      (navItem) => navItem.href !== '/painel/meus-leads' && navItem.href !== '/painel/equipamentos',
    ),
  }));
}
