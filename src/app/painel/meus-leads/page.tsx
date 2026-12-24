import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { ForbiddenError } from '@/server/errors';
import { logger } from '@/lib/logger';
import { listLeads, listGestorIntegrators } from '@/modules/leads/server/lead-read-service';
import { listAvailableProducts } from '@/modules/contracts/server/integrator-panel-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { LeadsTable } from '@/app/painel/leads/leads-table';

export const metadata = { title: 'Meus Leads — KHROMA CRM' };
export const dynamic = 'force-dynamic';

export default async function MeusLeadsPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  const isCoordinator = session.role === 'COORDENADOR';
  let leads;
  let integrators: Awaited<ReturnType<typeof listGestorIntegrators>> = [];
  let products: Awaited<ReturnType<typeof listAvailableProducts>> = [];
  try {
    [leads, integrators, products] = await Promise.all([
      listLeads(session),
      session.role === 'GESTOR' ? listGestorIntegrators(session) : Promise.resolve([]),
      isCoordinator ? Promise.resolve([]) : listAvailableProducts(session),
    ]);
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return (
        <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-pending-text)] bg-[var(--surface-card)] p-6 text-sm">
          <Heading as="h1" variant="h3" className="text-[var(--status-pending-text)]">Sem acesso a Meus Leads</Heading>
          <Text tone="secondary" className="mt-1">
            Seu perfil atual ({session.role}) não possui permissão para visualizar leads.
          </Text>
          <Link href="/painel" className="mt-3 inline-block text-xs font-semibold text-[var(--accent-brand-text)] underline">
            Voltar ao painel
          </Link>
        </div>
      );
    }
    logger.error('Falha ao carregar Meus Leads', {
      role: session.role,
      organizationId: session.organizationId,
      errorName: error instanceof Error ? error.name : 'UnknownError',
    });
    return (
      <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-danger-text)] bg-[var(--surface-card)] p-6 text-sm">
        <Heading as="h1" variant="h3" className="text-[var(--status-danger-text)]">Erro ao carregar Meus Leads</Heading>
        <Text tone="secondary" className="mt-1">
          Não foi possível consultar seus leads no momento. Tente novamente em instantes.
        </Text>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Leads Atribuídos à Sua Operação
        </Heading>
        <Text tone="secondary" className="mt-1">
          {session.role === 'GESTOR'
            ? 'Contatos capturados na sua região. Vincule o atendimento ao integrador responsável da sua carteira.'
            : isCoordinator
              ? 'Visão de acompanhamento (somente leitura) dos leads da carteira regional.'
              : 'Contatos capturados na sua região. Atenda o cliente e converta em Cliente com seus respectivos equipamentos.'}
        </Text>
      </div>

      <LeadsTable
        leads={leads}
        partners={integrators}
        products={products}
        isSupport={false}
        isGestor={session.role === 'GESTOR'}
        readOnly={isCoordinator}
        currentOrgId={session.organizationId}
      />
    </div>
  );
}
