import { redirect } from 'next/navigation';
import { getCachedSession } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { listDistributionPanel } from '@/modules/distribution/server/distribution-panel-read-service';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { DistributionSection } from '@/app/painel/apuracao/components/distribution-section';
import { ClosingBatchControls } from '@/app/painel/faturamento/closing-batch-controls';
import { ReportsTable } from '@/app/painel/faturamento/reports-table';
import { toDistributionDto } from '@/app/painel/apuracao/dto';

export const metadata = { title: 'Apuração & Distribuição — KHROMA CRM' };

/**
 * Apuração e conciliação do SUPORTE (Sprint I, §6.7). Gera o lote do período,
 * marca PAGO na transferência e concilia depois (Q-12); os fechamentos ficam
 * na mesma tela para a conferência pagamento ↔ cobrança ↔ linha ↔ lote.
 */
export default async function ApuracaoPage() {
  let session;
  try {
    session = await getCachedSession();
  } catch {
    redirect('/entrar');
  }

  if (!hasRolePermission(session.role, 'distribution:manage')) {
    redirect('/painel');
  }

  const data = await listDistributionPanel(session);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Apuração & Distribuição de Receitas
        </Heading>
        <Text tone="secondary" className="mt-1">
          Base da distribuição = licenças quitadas nos fechamentos do período. A taxa operacional de
          R$ 2,00 fica fora da base e vai integralmente ao SUPORTE (D-24).
        </Text>
      </div>

      <ClosingBatchControls />
      <DistributionSection runs={toDistributionDto(data.runs, data.companyNames)} orgNames={data.orgNames} />
      <ReportsTable reports={data.reports} orgNames={data.orgNames} scope="SUPORTE" />
    </div>
  );
}
