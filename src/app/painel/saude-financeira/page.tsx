import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import PainelLoading from '@/app/painel/loading';
import { SaudeFinanceiraContent } from './components/saude-financeira-content';

export const metadata = { title: 'Saúde Financeira — KHROMA CRM' };

type SearchParams = {
  readonly aba?: string;
  readonly filtro?: string;
  readonly faixa?: string;
  readonly integrador?: string;
};

export default async function SaudeFinanceiraPage({
  searchParams,
}: {
  readonly searchParams?: Promise<SearchParams>;
}) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const params = searchParams ? await searchParams : undefined;
  const initialTab = params?.aba === 'clientes' ? 'clientes' : 'integradores';

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Saúde Financeira
        </Heading>
        <Text tone="secondary" className="mt-1">
          Acompanhamento consolidado de adimplência, conexão Asaas e fechamentos (sem valores cobrados dos clientes).
        </Text>
      </div>

      <Suspense fallback={<PainelLoading />}>
        <SaudeFinanceiraContent
          session={session}
          initialTab={initialTab}
          filtro={params?.filtro}
          faixa={params?.faixa}
          integradorId={params?.integrador}
        />
      </Suspense>
    </div>
  );
}
