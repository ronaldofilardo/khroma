import { describe, expect, it } from 'vitest';
import { PUBLIC_NAV, PUBLIC_PROFILES, ROADMAP } from './nav';
import { PUBLIC_PAGES, SUPORTE_PAGE } from './pages';
import { GESTOR_FLOWCHART } from './flowcharts/gestor';
import { INTEGRADOR_FLOWCHART } from './flowcharts/integrador';
import { COORDENADOR_FLOWCHART } from './flowcharts/coordenador';
import { FUNCIONARIO_FLOWCHART } from './flowcharts/funcionario';
import { SUPORTE_FLOWCHART } from './flowcharts/suporte';
import type { AcademyPage } from './types';
import type { ProfileFlowchart } from './flowchart-types';

const FORBIDDEN_INTERNAL_PATTERN = /\bF(39|40|41)\b|StatusBadge|IntegratorCustodyDialog|ManualSerialInput/;
const FORBIDDEN_PUBLIC_ROUTES = ['/painel/compliance', '/painel/simulador', '/painel/gestores'];

function serializePublicText(): string {
  return JSON.stringify({
    pages: PUBLIC_PAGES,
    nav: PUBLIC_NAV,
    profiles: PUBLIC_PROFILES,
    roadmap: ROADMAP,
    gestorFlowchart: GESTOR_FLOWCHART,
    integradorFlowchart: INTEGRADOR_FLOWCHART,
    coordenadorFlowchart: COORDENADOR_FLOWCHART,
    funcionarioFlowchart: FUNCIONARIO_FLOWCHART,
  });
}

function collectHrefs(source: unknown): string[] {
  const matches = JSON.stringify(source).match(/\/painel[a-z0-9/?=&[\]-]*/gi) ?? [];
  return matches;
}

function findMissingFlowchartSections(flowchart: ProfileFlowchart, page: AcademyPage): string[] {
  const sectionIds = new Set(page.sections.map((section) => section.id));
  return flowchart.nodes
    .map((node) => node.sectionId)
    .filter((sectionId): sectionId is string => sectionId !== undefined && !sectionIds.has(sectionId));
}

function findMissingRoadmapAnchors(): string[] {
  const pageBySlug = new Map(PUBLIC_PAGES.map((page) => [page.slug, new Set(page.sections.map((sec) => sec.id))]));
  return ROADMAP
    .map((step) => step.href)
    .filter((href) => href.startsWith('/academy/'))
    .filter((href) => {
      const [pathPart = '', anchor = ''] = href.split('#');
      const slug = pathPart.replace('/academy/', '');
      return !pageBySlug.get(slug)?.has(anchor);
    });
}

describe('academy-content contracts', () => {
  it('não menciona XEQMATE em conteúdo, navegação ou fluxogramas públicos', () => {
    expect(serializePublicText()).not.toMatch(/xeqmate/i);
  });

  it('não expõe códigos internos nem nomes de componentes em nenhum manual', () => {
    const allContent = JSON.stringify({
      publicPages: PUBLIC_PAGES,
      supportPage: SUPORTE_PAGE,
      flowcharts: [GESTOR_FLOWCHART, INTEGRADOR_FLOWCHART, COORDENADOR_FLOWCHART, FUNCIONARIO_FLOWCHART, SUPORTE_FLOWCHART],
    });
    expect(allContent).not.toMatch(FORBIDDEN_INTERNAL_PATTERN);
  });

  it('não linka rotas removidas ou fora do menu em páginas e fluxogramas públicos', () => {
    const hrefs = collectHrefs({
      publicPages: PUBLIC_PAGES,
      gestorFlowchart: GESTOR_FLOWCHART,
      integradorFlowchart: INTEGRADOR_FLOWCHART,
      coordenadorFlowchart: COORDENADOR_FLOWCHART,
      funcionarioFlowchart: FUNCIONARIO_FLOWCHART,
    });
    const forbiddenHits = hrefs.filter((href) =>
      FORBIDDEN_PUBLIC_ROUTES.some((route) => href === route || href.startsWith(`${route}/`) || href.startsWith(`${route}?`)),
    );
    expect(forbiddenHits).toEqual([]);
  });

  it('mantém todas as âncoras do ROADMAP apontando para seções existentes', () => {
    expect(findMissingRoadmapAnchors()).toEqual([]);
  });

  it('mantém todos os sectionId dos fluxogramas apontando para seções válidas', () => {
    const gestorPage = PUBLIC_PAGES.find((page) => page.slug === 'gestor')!;
    const integradorPage = PUBLIC_PAGES.find((page) => page.slug === 'integrador')!;
    const coordenadorPage = PUBLIC_PAGES.find((page) => page.slug === 'coordenador')!;
    const funcionarioPage = PUBLIC_PAGES.find((page) => page.slug === 'funcionario')!;
    expect(findMissingFlowchartSections(GESTOR_FLOWCHART, gestorPage)).toEqual([]);
    expect(findMissingFlowchartSections(INTEGRADOR_FLOWCHART, integradorPage)).toEqual([]);
    expect(findMissingFlowchartSections(COORDENADOR_FLOWCHART, coordenadorPage)).toEqual([]);
    expect(findMissingFlowchartSections(FUNCIONARIO_FLOWCHART, funcionarioPage)).toEqual([]);
    expect(findMissingFlowchartSections(SUPORTE_FLOWCHART, SUPORTE_PAGE)).toEqual([]);
  });
});
