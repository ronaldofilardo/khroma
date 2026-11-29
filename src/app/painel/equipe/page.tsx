import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listHierarchy } from '@/modules/hierarchy/server/hierarchy-tree-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { TeamSection } from '@/app/painel/components/team-section';

export const metadata = { title: 'Equipe Interna — KHROMA CRM' };

export default async function EquipePage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  const hierarchyData = await listHierarchy(session);
  const team = 'team' in hierarchyData && Array.isArray(hierarchyData.team) ? hierarchyData.team : [];

  const isManager = session.role === 'GESTOR';
  const isIntegrator = session.role === 'INTEGRADOR';

  const title = isManager ? 'Coordenadores da Equipe' : 'Funcionários Técnicos';
  const subtitle = isManager
    ? 'Membros da equipe interna do Gestor com permissões delegadas e regra de teto.'
    : 'Técnicos e operadores da equipe do Integrador para atendimento às organizações.';

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          {title}
        </Heading>
        <Text tone="secondary" className="mt-1">
          {subtitle}
        </Text>
      </div>

      <TeamSection team={team} isManager={isManager} isIntegrator={isIntegrator} />
    </div>
  );
}
