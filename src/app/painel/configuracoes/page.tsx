import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { listCatalog, listIntegratorOptions } from '@/modules/catalog/server/catalog-read';
import { listSupportDeadlineConfigs } from '@/modules/billing/server/closing-deadline-config-read';
import { getSupportGeolocationPolicy } from '@/modules/locations/server/geolocation-policy-read';
import { getSupportUserManagement } from '@/modules/hierarchy/server/support-user-management-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { toCatalogDto } from '@/app/painel/configuracoes/catalog-serialization';
import { SupportConfigSubtabs } from '@/app/painel/configuracoes/components/support-config-subtabs';

export const metadata = { title: 'Configurações' };

/**
 * Área do SUPORTE (Sprint B, §6.1): catálogo, Fornecedor, preço de licença,
 * participações e inadimplência — gerenciados em subabas organizadas.
 */
export default async function ConfiguracoesPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'SUPORTE') {
    redirect('/painel');
  }

  const [rawCatalog, integrators, deadlines, geolocationPolicy, userManagement] = await Promise.all([
    listCatalog(session),
    listIntegratorOptions(session),
    listSupportDeadlineConfigs(session),
    getSupportGeolocationPolicy(session),
    getSupportUserManagement(session),
  ]);

  const catalog = toCatalogDto({ ...rawCatalog, integrators }, new Date());

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Configurações do SUPORTE
        </Heading>
        <Text tone="secondary" className="mt-1">
          Catálogo oficial de produtos e serviços, empresas responsáveis (Fornecedor), tabela de preços de
          licença, regras de participação e parâmetros de inadimplência.
        </Text>
      </div>

      <SupportConfigSubtabs
        catalog={catalog}
        deadlines={deadlines}
        geolocationPolicy={geolocationPolicy}
        userManagement={userManagement}
      />
    </div>
  );
}
