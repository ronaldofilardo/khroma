import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listDddRoutes } from '@/modules/leads/server/ddd-route-service';
import { listActivePartners } from '@/modules/hierarchy/server/hierarchy-summary-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { DddRoutesManager } from '@/app/painel/rotas-ddd/ddd-routes-manager';

export const metadata = { title: 'Roteamento por DDD — KHROMA CRM' };

export default async function RotasDddPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const [routes, partners] = await Promise.all([
    listDddRoutes(session),
    listActivePartners(session),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Roteamento Regional por DDD
        </Heading>
        <Text tone="secondary" className="mt-1">
          Associação automática de códigos de área (DDDs) aos Gestores e Integradores responsáveis.
        </Text>
      </div>

      <DddRoutesManager routes={routes} partners={partners} />
    </div>
  );
}
