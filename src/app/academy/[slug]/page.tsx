import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PUBLIC_PAGES, getPublicPage } from '../content/pages';
import { GESTOR_FLOWCHART } from '../content/flowcharts/gestor';
import { INTEGRADOR_FLOWCHART } from '../content/flowcharts/integrador';
import { COORDENADOR_FLOWCHART } from '../content/flowcharts/coordenador';
import { FUNCIONARIO_FLOWCHART } from '../content/flowcharts/funcionario';
import { ArticleView } from '../components/article-view';

export const dynamic = 'force-dynamic';
export const dynamicParams = false;

export function generateStaticParams() {
  return PUBLIC_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getPublicPage(slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    robots: { index: true, follow: true },
  };
}

/** Manual público por perfil ou página de recurso (SSG). */
export default async function AcademySlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getPublicPage(slug);
  if (!page) notFound();

  const flowchartsBySlug = {
    gestor: GESTOR_FLOWCHART,
    integrador: INTEGRADOR_FLOWCHART,
    coordenador: COORDENADOR_FLOWCHART,
    funcionario: FUNCIONARIO_FLOWCHART,
  } as const;
  const flowchart = slug in flowchartsBySlug ? flowchartsBySlug[slug as keyof typeof flowchartsBySlug] : undefined;

  return <ArticleView page={page} flowchart={flowchart} />;
}
