import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listLeads } from '@/modules/leads/server/lead-read-service';
import { listActivePartners } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { LeadsTable } from '@/app/painel/leads/leads-table';

export const metadata = { title: 'Leads & Roteamento — KHROMA CRM' };

export default async function LeadsPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'SUPORTE') {
    redirect('/painel/meus-leads');
  }

  const [leads, partners] = await Promise.all([
    listLeads(session),
    listActivePartners(session),
  ]);

  const unroutedCount = leads.filter((leadItem) => leadItem.status === 'UNROUTED').length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Leads Recebidos (Landing Page)
        </Heading>
        <Text tone="secondary" className="mt-1">
          Ingestão em tempo real de contatos da landing page e roteamento inteligente por DDD.
        </Text>
      </div>

      {unroutedCount > 0 && (
        <div className="rounded-lg border border-[var(--border-default)] border-l-2 border-l-[var(--status-pending-text)] bg-[var(--surface-card)] p-4">
          <div className="font-semibold text-[var(--status-pending-text)]">
            Atenção: {unroutedCount} lead(s) pendente(s) de roteamento (DDD sem parceiro configurado).
          </div>
          <div className="mt-1 text-sm text-[var(--text-secondary)]">
            Você pode atribuir manualmente o parceiro na tabela abaixo ou configurar o DDD em &quot;Roteamento por DDD&quot;.
          </div>
        </div>
      )}

      <LeadsTable leads={leads} partners={partners} isSupport={true} />
    </div>
  );
}
