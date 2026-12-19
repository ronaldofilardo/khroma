import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { tryAuthenticateRequest } from '@/server/authenticate';
import { SUPORTE_PAGE } from '../content/pages';
import { SUPORTE_FLOWCHART } from '../content/flowcharts/suporte';
import { ArticleView } from '../components/article-view';

export const metadata: Metadata = {
  title: SUPORTE_PAGE.title,
  description: SUPORTE_PAGE.description,
  robots: { index: false, follow: false },
};

/** Manual do SUPORTE — rota autenticada exclusiva para o papel SUPORTE. */
export default async function AcademySuportePage() {
  const session = await tryAuthenticateRequest();
  if (session === null) {
    redirect('/entrar');
  }
  if (session.role !== 'SUPORTE') {
    redirect('/academy');
  }

  return <ArticleView page={SUPORTE_PAGE} flowchart={SUPORTE_FLOWCHART} />;
}
