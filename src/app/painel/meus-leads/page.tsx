import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listLeads, listGestorIntegrators } from '@/modules/leads/server/lead-read-service';
import { listAvailableProducts } from '@/modules/contracts/server/integrator-panel-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { LeadsTable } from '@/app/painel/leads/leads-table';

export const metadata = { title: 'Meus Leads — KHROMA CRM' };

export default async function MeusLeadsPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  const leads = await listLeads(session);
  const integrators = session.role === 'GESTOR' ? await listGestorIntegrators(session) : [];
  const products = await listAvailableProducts(session);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Leads Atribuídos à Sua Operação
        </Heading>
        <Text tone="secondary" className="mt-1">
          {session.role === 'GESTOR'
            ? 'Contatos capturados na sua região. Vincule o atendimento ao integrador responsável da sua carteira.'
            : 'Contatos capturados na sua região. Atenda o cliente e converta em Consumidor Final com seus respectivos equipamentos.'}
        </Text>
      </div>

      <LeadsTable
        leads={leads}
        partners={integrators}
        products={products}
        isSupport={false}
        isGestor={session.role === 'GESTOR'}
        currentOrgId={session.organizationId}
      />
    </div>
  );
}
