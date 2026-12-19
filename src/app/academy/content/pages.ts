import type { AcademyPage } from './types';
import { SUPORTE_PAGE } from './profiles/suporte';
import { GESTOR_PAGE } from './profiles/gestor';
import { COORDENADOR_PAGE } from './profiles/coordenador';
import { INTEGRADOR_PAGE } from './profiles/integrador';
import { FUNCIONARIO_PAGE } from './profiles/funcionario';
import { ESTOQUISTA_PAGE } from './profiles/estoquista';
import { GLOSSARIO_PAGE } from './resources/glossario';
import { MODELOS_PAGE } from './resources/modelos';
import { ATENDIMENTO_PAGE } from './resources/atendimento';

export { SUPORTE_PAGE };

export const PUBLIC_PAGES: readonly AcademyPage[] = [
  GESTOR_PAGE,
  COORDENADOR_PAGE,
  INTEGRADOR_PAGE,
  FUNCIONARIO_PAGE,
  ESTOQUISTA_PAGE,
  GLOSSARIO_PAGE,
  MODELOS_PAGE,
  ATENDIMENTO_PAGE,
];

export function getPublicPage(slug: string): AcademyPage | undefined {
  return PUBLIC_PAGES.find((page) => page.slug === slug);
}
