import { notFound, redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { getIntegratorAsaasAccountSummary } from '@/modules/billing/server/integrator-asaas-account-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { IntegratorAsaasOnboardingPanel } from '@/app/painel/faturamento/components/integrator-asaas-onboarding-panel';

export const metadata = { title: 'Asaas do Integrador — KHROMA CRM' };

type PageProps = {
  readonly params: Promise<{ readonly integratorId: string }>;
};

export default async function IntegratorAsaasOnboardingPage({ params }: PageProps) {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }
  if (session.role !== 'GESTOR' && session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const { integratorId } = await params;
  let asaasAccount;
  try {
    asaasAccount = await getIntegratorAsaasAccountSummary(session, integratorId);
  } catch (error) {
    if (error instanceof ForbiddenError || error instanceof NotFoundError || error instanceof ValidationError) {
      notFound();
    }
    throw error;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">Configuração Asaas do Integrador</Heading>
        <Text tone="secondary" className="mt-1">
          Auxilie o integrador a conectar a conta própria dele no Asaas para emitir links de pagamento aos clientes finais.
        </Text>
      </div>
      <IntegratorAsaasOnboardingPanel
        integratorId={integratorId}
        account={asaasAccount}
        canSelectSandbox={session.role === 'SUPORTE'}
      />
    </div>
  );
}
