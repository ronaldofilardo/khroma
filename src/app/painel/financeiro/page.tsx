import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import PainelLoading from '@/app/painel/loading';
import { FinanceiroContent } from '@/app/painel/financeiro/components/financeiro-content';

export const metadata = { title: 'Financeiro — KHROMA CRM' };

export default async function FinanceiroPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'INTEGRADOR' && session.role !== 'FUNCIONARIO') {
    redirect('/painel');
  }

  const canManage = session.role === 'INTEGRADOR';

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Financeiro
        </Heading>
        <Text tone="secondary" className="mt-1">
          Acompanhe boletos de comodato, fechamento mensal e solicitações de ativação devidos à
          Khroma, separados das cobranças aos seus clientes finais.
        </Text>
      </div>

      <Suspense fallback={<PainelLoading />}>
        <FinanceiroContent session={session} canManage={canManage} />
      </Suspense>
    </div>
  );
}
