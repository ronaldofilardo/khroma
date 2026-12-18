import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { GestorKpiGrid } from '@/app/painel/components/gestor-kpi-grid';
import { QuickActionsGrid } from '@/app/painel/components/quick-actions-grid';
import {
  IntegratorsTable,
  type IntegratorItem,
} from '@/app/painel/components/integrators-table';

type TeamMember = {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: string;
};

export function GestorOverview({
  integrators,
  team,
}: {
  readonly integrators: readonly IntegratorItem[];
  readonly team: readonly TeamMember[];
}) {
  const asaasCount = integrators.filter((integ) => integ.paymentFlow === 'DIRETO').length;
  const ownPaymentCount = integrators.length - asaasCount;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Minha Carteira Regional
        </Heading>
        <Text tone="secondary" className="mt-1">
          Acompanhamento e gestão dos Integradores e equipe sob sua responsabilidade.
        </Text>
      </div>

      <GestorKpiGrid
        totalIntegrators={integrators.length}
        asaasCount={asaasCount}
        ownPaymentCount={ownPaymentCount}
        teamCount={team.length}
      />

      <QuickActionsGrid role="GESTOR" />

      <IntegratorsTable integrators={integrators} />
    </div>
  );
}
